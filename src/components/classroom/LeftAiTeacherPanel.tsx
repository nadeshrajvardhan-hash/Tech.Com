import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Code2,
  FastForward,
  HelpCircle,
  Lightbulb,
  Loader2,
  Menu,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  StepForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ApiError,
  CLASSROOM_STAGES,
  apiRequest,
  getTutorialApiPrefix,
  resolveClientTutorialKey,
  type AiErrorCategory,
  type AiTeachingStructuredContent,
  type CurriculumSubtopic,
  type CurriculumTopic,
  type LanguageStyle,
  type StudentTopicMasteryRecord,
  type TeachResponse,
  type TeachingMode,
  type WorkspaceMode,
} from '../../lib/api';
import { MarkdownRenderer, getMarkdownRevealUnits } from '../MarkdownRenderer';

export interface TeacherFeedItem {
  id: string;
  role: 'teacher' | 'student';
  title?: string;
  stageNumber?: number;
  mode?: TeachingMode;
  content: string;
  sources?: TeachResponse['sources'];
  revisionUsed?: number | null;
  groundedInOfficialCurriculum?: boolean;
  requestId?: string;
  responseTimeMs?: number;
  structuredContent?: AiTeachingStructuredContent;
  recommendedReview?: string[];
  suggestedFollowUps?: string[];
  timestamp: string;
  continuedAfter?: boolean;
}

export interface ExternalTeacherRequest {
  id: number;
  mode: TeachingMode;
  prompt: string;
  title: string;
  code?: string;
  consoleError?: string;
  stageIndex?: number;
}

interface PendingTeacherCall {
  mode: TeachingMode;
  stageIndex?: number;
  userMessage?: string;
  studentBubble?: string;
  title?: string;
  includeCode?: boolean;
  overrideCode?: string;
  overrideError?: string;
  bypassCache?: boolean;
  markStageCompleteOnSuccess?: number;
}

interface ErrorState {
  message: string;
  category?: AiErrorCategory;
  requestId?: string;
  retryable: boolean;
}

type VoiceRate = 0.85 | 1.0 | 1.15 | 1.3;
type TeacherVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon';

const VOICE_OPTIONS: { id: TeacherVoiceName; label: string }[] = [
  { id: 'Kore', label: 'Kore' },
  { id: 'Zephyr', label: 'Zephyr' },
  { id: 'Puck', label: 'Puck' },
  { id: 'Charon', label: 'Charon' },
];

const RATE_OPTIONS: VoiceRate[] = [0.85, 1.0, 1.15, 1.3];

const ERROR_CATEGORY_LABELS: Record<AiErrorCategory, string> = {
  backend_unavailable: 'Backend Unavailable',
  provider_unavailable: 'AI Provider Unavailable',
  auth_expired: 'Session Expired',
  invalid_request: 'Invalid Request',
  timeout: 'Request Timeout',
  rate_limited: 'Rate Limited',
  invalid_response: 'Incomplete AI Response',
  network_error: 'Network Interruption',
};

/**
 * Keeps normal human-paced mentor responses (<= 195 words) together as one natural
 * complete explanation, and only splits very long multi-section replies cleanly
 * without cutting inside fenced code blocks.
 */
function splitIntoReadingBeats(markdown: string): string[] {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const totalWords = normalized.split(/\s+/).filter(Boolean).length;
  if (totalWords <= 195) {
    return [normalized];
  }

  const blocks: string[] = [];
  const lines = normalized.split('\n');
  let buffer: string[] = [];
  let inCodeFence = false;

  const flush = () => {
    const joined = buffer.join('\n').trim();
    if (joined) blocks.push(joined);
    buffer = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (!inCodeFence) {
        flush();
        inCodeFence = true;
        buffer.push(line);
      } else {
        buffer.push(line);
        inCodeFence = false;
        flush();
      }
      continue;
    }

    if (inCodeFence) {
      buffer.push(line);
      continue;
    }

    if (!line.trim()) {
      flush();
    } else if (/^#{1,3}\s+/.test(line.trim())) {
      flush();
      buffer.push(line);
      flush();
    } else {
      buffer.push(line);
    }
  }
  flush();

  if (blocks.length <= 2) {
    return [normalized];
  }

  const beats: string[] = [];
  let currentBlocks: string[] = [];
  let currentWords = 0;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const isHeading = /^#{1,3}\s+/.test(block);
    const isCode = block.startsWith('```');
    const words = block.split(/\s+/).filter(Boolean).length;

    if (isHeading && currentBlocks.length > 0 && currentWords >= 95) {
      beats.push(currentBlocks.join('\n\n'));
      currentBlocks = [block];
      currentWords = words;
      continue;
    }

    currentBlocks.push(block);
    currentWords += words;

    const nextIsCode = i + 1 < blocks.length && blocks[i + 1].startsWith('```');
    const reachedTarget = currentWords >= 135 || (isCode && currentWords >= 90);

    if (!isHeading && !nextIsCode && reachedTarget && i < blocks.length - 1) {
      beats.push(currentBlocks.join('\n\n'));
      currentBlocks = [];
      currentWords = 0;
    }
  }

  if (currentBlocks.length > 0) {
    const tail = currentBlocks.join('\n\n');
    if (beats.length > 0 && currentWords < 35 && !tail.startsWith('```')) {
      beats[beats.length - 1] = `${beats[beats.length - 1]}\n\n${tail}`;
    } else {
      beats.push(tail);
    }
  }

  return beats;
}

function stripMarkdownForSpeech(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' Look at this code example on your screen. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^#{1,4}\s+/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes normalized cumulative timing weights (0..1) for each reveal unit
 * so longer words and punctuation pauses stay naturally locked to spoken audio.
 */
function buildUnitTimeline(units: string[]): number[] {
  if (units.length === 0) return [];
  const weights = units.map((u) => {
    if (u === '__CODE_BLOCK__') return 14;
    const clean = u.replace(/\n$/, '');
    let w = Math.max(3, clean.length + 1.5);
    if (u.endsWith('\n')) w += 9;
    else if (/[.!?]$/.test(clean)) w += 6.5;
    else if (/[,;:—]$/.test(clean)) w += 3.5;
    return w;
  });
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let running = 0;
  return weights.map((w) => {
    running += w;
    return running / total;
  });
}

function pickBestBrowserVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const preferred = [
    /Google US English/i,
    /Samantha/i,
    /Aria/i,
    /Jenny/i,
    /Natural/i,
    /en-US/i,
    /en-GB/i,
    /^en/i,
  ];
  for (const rx of preferred) {
    const found = voices.find((v) => rx.test(v.name) || rx.test(v.lang));
    if (found) return found;
  }
  return voices[0];
}

interface LeftAiTeacherPanelProps {
  sessionId: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  chapterId: string;
  chapterTitle: string;
  topicId: string;
  topicTitle: string;
  topicSummary: string;
  topicDescription: string;
  learningObjectives: string[];
  subtopics: CurriculumSubtopic[];
  activeSubtopic: CurriculumSubtopic | null;
  onSelectSubtopic: (subtopicId: string | null) => void;
  richTopic?: CurriculumTopic;
  mastery?: StudentTopicMasteryRecord | null;
  currentStage: number;
  completedStages: number[];
  paused: boolean;
  languageStyle: LanguageStyle;
  level: 'beginner' | 'intermediate' | 'advanced';
  restoredFeed?: TeacherFeedItem[] | null;
  onFeedChange?: (feed: TeacherFeedItem[]) => void;
  onStageChange: (stage: number, markCompleted?: number) => void;
  onMarkStageComplete: (stage: number) => void;
  onKnowledgeCheckAnswered?: (stage: number) => void;
  onPausedChange: (paused: boolean) => void;
  onLanguageStyleChange: (style: LanguageStyle) => void;
  onLevelChange: (level: 'beginner' | 'intermediate' | 'advanced') => void;
  onOpenOutline: () => void;
  activeCellCode?: string;
  lastConsoleOutput?: string;
  lastConsoleError?: string;
  externalRequest?: ExternalTeacherRequest | null;
  onWorkspaceSync: (sync: {
    recommendedMode: WorkspaceMode;
    highlightCellIndex?: number;
    highlightNodeIndex?: number;
  }) => void;
  onTryCodeInLab: (code: string) => void;
  onNextConcept?: () => void;
  hasNextConcept?: boolean;
}

export function LeftAiTeacherPanel({
  sessionId,
  courseId,
  courseSlug,
  courseTitle,
  chapterId,
  topicId,
  topicTitle,
  topicSummary,
  topicDescription,
  subtopics,
  activeSubtopic,
  onSelectSubtopic,
  currentStage,
  completedStages,
  paused,
  languageStyle,
  level,
  restoredFeed,
  onFeedChange,
  onStageChange,
  onMarkStageComplete,
  onKnowledgeCheckAnswered,
  onPausedChange,
  onOpenOutline,
  activeCellCode,
  lastConsoleOutput,
  lastConsoleError,
  externalRequest,
  onWorkspaceSync,
  onTryCodeInLab,
  onNextConcept,
  hasNextConcept,
}: LeftAiTeacherPanelProps) {
  const [feed, setFeed] = useState<TeacherFeedItem[]>([]);
  const [pendingBeats, setPendingBeats] = useState<TeacherFeedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<ErrorState | null>(null);
  const [lastFailedCall, setLastFailedCall] = useState<PendingTeacherCall | null>(null);
  const [question, setQuestion] = useState('');
  const [started, setStarted] = useState(false);
  const [awaitingKnowledgeCheck, setAwaitingKnowledgeCheck] = useState(false);

  // Live AI Voice Agent + Audio-Synced Word Streaming (ON by default like DataCamp Optima!)
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('kestrel_voice_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [voiceName, setVoiceName] = useState<TeacherVoiceName>('Kore');
  const [voiceRate, setVoiceRate] = useState<VoiceRate>(1.0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioDrivenSync, setAudioDrivenSync] = useState(false);

  const [streamingItemId, setStreamingItemId] = useState<string | null>(null);
  const [visibleWordCount, setVisibleWordCount] = useState<number>(0);

  // Popovers & Scroll
  const [pacingMenuOpen, setPacingMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [showJumpLatest, setShowJumpLatest] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef<boolean>(false);
  const lastExtIdRef = useRef<number>(0);
  const lastTopicKeyRef = useRef<string>('');
  const hydratedSessionKeyRef = useRef<string>('');
  const userInteractedRef = useRef<boolean>(false);
  const pacingMenuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  const tutorialKey = useMemo(
    () =>
      resolveClientTutorialKey({
        courseId,
        courseSlug,
        courseTitle,
        topicId,
      }),
    [courseId, courseSlug, courseTitle, topicId]
  );

  const tutorialApiPrefix = useMemo(
    () =>
      getTutorialApiPrefix({
        courseId,
        courseSlug,
        courseTitle,
        topicId,
      }),
    [courseId, courseSlug, courseTitle, topicId]
  );

  // Audio playback & stage-ahead prefetch refs (TTS cooldown isolated per tutorial)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobCacheRef = useRef<Map<string, string>>(new Map());
  const audioInFlightRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const stagePrefetchRef = useRef<Map<string, Promise<TeachResponse>>>(new Map());
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsCooldownByTutorialRef = useRef<Map<string, number>>(new Map());
  const narrationRunIdRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const activeStreamingItem = useMemo(
    () => (streamingItemId ? feed.find((f) => f.id === streamingItemId) || null : null),
    [feed, streamingItemId]
  );

  const activeRevealUnits = useMemo(() => {
    if (!activeStreamingItem) return [];
    return getMarkdownRevealUnits(activeStreamingItem.content);
  }, [activeStreamingItem]);

  const isStreaming = Boolean(
    activeStreamingItem &&
      (audioLoading || visibleWordCount < activeRevealUnits.length)
  );

  const stopAllAudio = useCallback(() => {
    narrationRunIdRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLoading(false);
    setIsAudioPlaying(false);
    setAudioDrivenSync(false);
  }, []);

  const fetchTtsAudioUrl = useCallback(
    async (text: string, selectedVoice: TeacherVoiceName): Promise<string | null> => {
      const spoken = stripMarkdownForSpeech(text);
      if (!spoken) return null;
      const cacheKey = `${tutorialKey}::${selectedVoice}::${spoken}`;
      const existing = audioBlobCacheRef.current.get(cacheKey);
      if (existing) return existing;

      // Respect per-tutorial Gemini TTS quota cooldown so each tutorial tracks its own quota cleanly
      const cooldownStorageKey = `kestrel_tts_cooldown_until_${tutorialKey}`;
      let cooldownUntil = ttsCooldownByTutorialRef.current.get(tutorialKey) || 0;
      if (!cooldownUntil) {
        try {
          const saved = Number(window.sessionStorage.getItem(cooldownStorageKey) || '0');
          if (Number.isFinite(saved) && saved > 0) {
            cooldownUntil = saved;
            ttsCooldownByTutorialRef.current.set(tutorialKey, saved);
          }
        } catch {
          // ignore storage errors
        }
      }
      if (Date.now() < cooldownUntil) {
        return null;
      }

      // Coalesce concurrent requests for the exact same beat
      const inFlight = audioInFlightRef.current.get(cacheKey);
      if (inFlight) return inFlight;

      const reqPromise = (async () => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 12_000);
        try {
          const res = await fetch(`${tutorialApiPrefix}/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              text: spoken,
              voiceName: selectedVoice,
              courseId,
              topicId,
            }),
          });
          const contentType = res.headers.get('content-type') || '';
          if (
            res.status === 429 ||
            res.status === 502 ||
            res.status === 503 ||
            contentType.includes('application/json')
          ) {
            let retrySec = res.status === 429 ? 600 : 120;
            try {
              const payload = (await res.json()) as {
                fallback?: string;
                retryAfterSec?: number;
              };
              if (typeof payload.retryAfterSec === 'number' && payload.retryAfterSec > 0) {
                retrySec = payload.retryAfterSec;
              }
            } catch {
              // ignore non-JSON body
            }
            const until = Date.now() + retrySec * 1000;
            ttsCooldownByTutorialRef.current.set(tutorialKey, until);
            try {
              window.sessionStorage.setItem(cooldownStorageKey, String(until));
            } catch {
              // ignore storage errors
            }
            return null;
          }
          if (!res.ok) return null;
          const blob = await res.blob();
          if (!blob || blob.size < 100) return null;
          const url = URL.createObjectURL(blob);
          audioBlobCacheRef.current.set(cacheKey, url);
          return url;
        } catch {
          return null;
        } finally {
          window.clearTimeout(timer);
          audioInFlightRef.current.delete(cacheKey);
        }
      })();

      audioInFlightRef.current.set(cacheKey, reqPromise);
      return reqPromise;
    },
    [tutorialKey, tutorialApiPrefix, courseId, topicId]
  );

  // Avoid speculative TTS prefetching to conserve daily Gemini TTS quota; audio is fetched on-demand when a beat plays.
  const prefetchBeatAudio = useCallback(
    (_beat: TeacherFeedItem | string | undefined, _selectedVoice: TeacherVoiceName) => {
      // Intentionally no-op: text stages prefetch below, while voice audio synthesizes on-demand per spoken beat.
    },
    []
  );

  const getStagePrefetchKey = useCallback(
    (stageIndex: number) =>
      `${tutorialKey}::${topicId}::${activeSubtopic?.id || 'root'}::s${stageIndex}::${languageStyle}::${level}`,
    [tutorialKey, topicId, activeSubtopic?.id, languageStyle, level]
  );

  // Background-prefetch the next stage WITH actual recent conversation history so the AI knows
  // exactly what it already taught in earlier stages and never repeats itself.
  const prefetchStage = useCallback(
    (stageIndex: number, historySnapshot?: { role: string; content: string }[]) => {
      if (!topicId || stageIndex < 1 || stageIndex > CLASSROOM_STAGES.length) return;
      const key = getStagePrefetchKey(stageIndex);
      if (stagePrefetchRef.current.has(key)) return;

      const promise = apiRequest<TeachResponse>(`${tutorialApiPrefix}/teach`, {
        method: 'POST',
        body: {
          sessionId,
          courseId,
          courseTitle,
          chapterId,
          topicId,
          topicTitle,
          topicSummary,
          topicDescription,
          subtopicId: activeSubtopic?.id || undefined,
          mode: 'teach_me',
          stageIndex,
          languageStyle,
          level,
          history: historySnapshot ?? [],
        },
      }).catch((err) => {
        stagePrefetchRef.current.delete(key);
        throw err;
      });

      stagePrefetchRef.current.set(key, promise);
      promise.catch(() => {});
    },
    [
      tutorialApiPrefix,
      topicId,
      topicTitle,
      topicSummary,
      topicDescription,
      activeSubtopic?.id,
      sessionId,
      courseId,
      courseTitle,
      chapterId,
      languageStyle,
      level,
      getStagePrefetchKey,
    ]
  );

  const startBrowserSpeechFallback = useCallback(
    (item: TeacherFeedItem, runId: number, totalUnits: number) => {
      setAudioDrivenSync(false);
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      const spoken = stripMarkdownForSpeech(item.content);
      if (!spoken) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spoken);
      const bestVoice = pickBestBrowserVoice();
      if (bestVoice) utterance.voice = bestVoice;
      utterance.rate = voiceRate;

      utterance.onstart = () => {
        if (narrationRunIdRef.current !== runId) return;
        setIsAudioPlaying(true);
        setAutoplayBlocked(false);
      };
      utterance.onend = () => {
        if (narrationRunIdRef.current !== runId) return;
        setIsAudioPlaying(false);
        setVisibleWordCount(totalUnits);
        setStreamingItemId(null);
      };
      utterance.onerror = () => {
        if (narrationRunIdRef.current !== runId) return;
        setIsAudioPlaying(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [voiceRate]
  );

  /**
   * Starts streaming a teacher beat with LIVE Gemini AI Voice narration synchronized
   * word-by-word to the spoken audio playback!
   */
  const startNarratedBeat = useCallback(
    async (item: TeacherFeedItem, opts?: { forceVoice?: boolean }) => {
      stopAllAudio();
      const runId = narrationRunIdRef.current;
      const units = getMarkdownRevealUnits(item.content);
      const timeline = buildUnitTimeline(units);

      userScrolledUpRef.current = false;
      setShowJumpLatest(false);
      setStreamingItemId(item.id);
      setVisibleWordCount(0);

      const shouldSpeak = opts?.forceVoice ?? voiceEnabled;
      if (!shouldSpeak) {
        setAudioDrivenSync(false);
        return;
      }

      // Only show brief "starting to speak" indicator if audio isn't already pre-buffered in cache
      const spokenKey = `${tutorialKey}::${voiceName}::${stripMarkdownForSpeech(item.content)}`;
      const alreadyBuffered = audioBlobCacheRef.current.has(spokenKey);
      if (!alreadyBuffered) {
        setAudioLoading(true);
      }

      try {
        const audioUrl = await fetchTtsAudioUrl(item.content, voiceName);
        if (narrationRunIdRef.current !== runId) return;

        if (!audioUrl) {
          setAudioLoading(false);
          startBrowserSpeechFallback(item, runId, units.length);
          return;
        }

        const audio = new Audio(audioUrl);
        audio.playbackRate = voiceRate;
        audioRef.current = audio;

        audio.onended = () => {
          if (narrationRunIdRef.current !== runId) return;
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          setIsAudioPlaying(false);
          setAudioDrivenSync(false);
          setVisibleWordCount(units.length);
          setStreamingItemId(null);
        };

        audio.onerror = () => {
          if (narrationRunIdRef.current !== runId) return;
          setIsAudioPlaying(false);
          setAudioDrivenSync(false);
          startBrowserSpeechFallback(item, runId, units.length);
        };

        try {
          await audio.play();
          if (narrationRunIdRef.current !== runId) {
            audio.pause();
            return;
          }
          setAudioLoading(false);
          setAutoplayBlocked(false);
          setIsAudioPlaying(true);
          setAudioDrivenSync(true);

          // Lock word-by-word reveal tightly to actual spoken audio progress!
          const syncFrame = () => {
            if (narrationRunIdRef.current !== runId || !audioRef.current) return;
            const el = audioRef.current;
            if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
              // Slight 3% visual lead so each word glides in right as the narrator begins pronouncing it
              const progress = Math.min(1, (el.currentTime + 0.12) / el.duration);
              let count = 0;
              while (count < timeline.length && timeline[count] <= progress) {
                count++;
              }
              const targetCount = Math.max(1, Math.min(units.length, count + 1));
              setVisibleWordCount((prev) => (targetCount > prev ? targetCount : prev));
            } else if (el.currentTime > 0.25) {
              // Some browsers report Infinity/NaN duration for streamed WAV blobs — fall back to timed reveal so text never freezes
              setAudioDrivenSync(false);
              return;
            }
            if (!el.ended) {
              rafRef.current = requestAnimationFrame(syncFrame);
            }
          };
          rafRef.current = requestAnimationFrame(syncFrame);
        } catch (playErr) {
          if (narrationRunIdRef.current !== runId) return;
          setAudioLoading(false);
          // Browser blocked autoplay before user's first click — fall back smoothly & offer 1-click Listen!
          if (playErr instanceof DOMException && playErr.name === 'NotAllowedError') {
            setAutoplayBlocked(true);
            setAudioDrivenSync(false);
          } else {
            startBrowserSpeechFallback(item, runId, units.length);
          }
        }
      } catch (err) {
        if (narrationRunIdRef.current !== runId) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAudioLoading(false);
        startBrowserSpeechFallback(item, runId, units.length);
      }
    },
    [
      stopAllAudio,
      tutorialKey,
      voiceEnabled,
      voiceName,
      voiceRate,
      fetchTtsAudioUrl,
      startBrowserSpeechFallback,
    ]
  );

  const finishStreamingNow = useCallback(() => {
    stopAllAudio();
    if (!activeStreamingItem) return;
    setVisibleWordCount(activeRevealUnits.length);
    setStreamingItemId(null);
  }, [stopAllAudio, activeStreamingItem, activeRevealUnits.length]);

  // Fallback timer-driven cadence ONLY when voice is muted, blocked by autoplay, or using browser speech
  useEffect(() => {
    if (!activeStreamingItem) return;
    if (paused || audioLoading || audioDrivenSync) return;

    if (visibleWordCount >= activeRevealUnits.length) {
      setStreamingItemId(null);
      return;
    }

    const baseMs = Math.round(68 / voiceRate);
    const prevUnit = visibleWordCount > 0 ? activeRevealUnits[visibleWordCount - 1] : '';

    let delay = visibleWordCount === 0 ? 120 : baseMs;
    if (prevUnit === '__CODE_BLOCK__') {
      delay = Math.min(340, baseMs * 4.5);
    } else if (prevUnit.endsWith('\n')) {
      delay = Math.min(380, baseMs * 5);
    } else if (/[.!?]$/.test(prevUnit)) {
      delay = Math.min(260, baseMs * 3.4);
    } else if (/[,;:—]$/.test(prevUnit)) {
      delay = Math.min(160, baseMs * 2);
    }

    const timer = window.setTimeout(() => {
      setVisibleWordCount((c) => c + 1);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    activeStreamingItem,
    activeRevealUnits,
    visibleWordCount,
    paused,
    audioLoading,
    audioDrivenSync,
    voiceRate,
  ]);

  // Sync live playbackRate if learner changes speed while speaking
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = voiceRate;
    }
  }, [voiceRate]);

  // Pause & resume BOTH Gemini Audio and browser speech cleanly
  useEffect(() => {
    if (audioRef.current) {
      if (paused) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      } else if (voiceEnabled && !audioRef.current.ended) {
        audioRef.current.play().then(() => setIsAudioPlaying(true)).catch(() => {});
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (paused && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
      } else if (!paused && voiceEnabled && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  }, [paused, voiceEnabled]);

  // Cleanup audio & blob URLs on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
      audioBlobCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      audioBlobCacheRef.current.clear();
    };
  }, [stopAllAudio]);

  // Smooth auto-follow while words flow in (contained inside feed panel)
  useEffect(() => {
    if (!userScrolledUpRef.current && scrollContainerRef.current) {
      const el = scrollContainerRef.current;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: isStreaming ? 'auto' : 'smooth',
      });
    }
  }, [feed.length, visibleWordCount, loading, isStreaming]);

  const buildWelcomeItem = (): TeacherFeedItem => {
    const focusTitle = activeSubtopic ? activeSubtopic.title : topicTitle;
    return {
      id: `intro-${topicId}-${activeSubtopic?.id || 'root'}`,
      role: 'teacher',
      title: focusTitle,
      content: `Welcome! Let's learn **${focusTitle}** together. Click **Continue** when you're ready, and I'll walk you through it step by step like a personal mentor.`,
      timestamp: new Date().toISOString(),
    };
  };

  // Close popovers on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (pacingMenuRef.current && !pacingMenuRef.current.contains(e.target as Node)) {
        setPacingMenuOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  // Clear stale stage prefetches if learning preferences change
  useEffect(() => {
    stagePrefetchRef.current.clear();
  }, [topicId, activeSubtopic?.id, languageStyle, level]);

  // Restore saved session OR narrate opening beat when switching topic/subtopic
  useEffect(() => {
    const key = `${topicId}::${activeSubtopic?.id || 'root'}`;
    const isTopicSwitch = lastTopicKeyRef.current !== key;
    if (isTopicSwitch) {
      userInteractedRef.current = false;
    }

    if (
      restoredFeed &&
      restoredFeed.length > 0 &&
      hydratedSessionKeyRef.current !== key &&
      !userInteractedRef.current
    ) {
      lastTopicKeyRef.current = key;
      hydratedSessionKeyRef.current = key;
      stopAllAudio();
      setFeed(restoredFeed);
      setPendingBeats([]);
      setStreamingItemId(null);
      setVisibleWordCount(0);
      const hasTaughtStage = restoredFeed.some(
        (m) => m.role === 'teacher' && typeof m.stageNumber === 'number'
      );
      const isAlreadyStarted = hasTaughtStage || completedStages.length > 0 || currentStage > 1;
      setStarted(isAlreadyStarted);
      setErrorState(null);
      setLastFailedCall(null);
      // Warm up the next stage in the background with real conversation history
      const nextToWarm = isAlreadyStarted ? currentStage + 1 : 1;
      if (nextToWarm <= CLASSROOM_STAGES.length) {
        const restoredHistory = restoredFeed
          .filter((item) => !item.id.startsWith('intro-'))
          .slice(-6)
          .map((item) => ({
            role: item.role === 'teacher' ? 'assistant' : 'user',
            content: item.content,
          }));
        prefetchStage(nextToWarm, restoredHistory);
      }
      return;
    }

    if (isTopicSwitch) {
      lastTopicKeyRef.current = key;
      const welcome = buildWelcomeItem();
      setFeed([welcome]);
      setPendingBeats([]);
      const isAlreadyStarted = completedStages.length > 0 || currentStage > 1;
      setStarted(isAlreadyStarted);
      setErrorState(null);
      setLastFailedCall(null);
      setAwaitingKnowledgeCheck(false);
      startNarratedBeat(welcome);
      // Prefetch Stage 1 (or current stage) + its AI voice immediately while Welcome plays!
      prefetchStage(isAlreadyStarted ? currentStage : 1);
    }
  }, [topicId, activeSubtopic?.id, restoredFeed]);

  // Persist feed cleanly
  useEffect(() => {
    if (feed.length > 0 && onFeedChange) {
      onFeedChange(feed);
    }
  }, [feed]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 120;
    userScrolledUpRef.current = scrolledUp;
    setShowJumpLatest(distanceFromBottom > 160);
  };

  const scrollToLatest = () => {
    userScrolledUpRef.current = false;
    setShowJumpLatest(false);
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  };

  const toggleVoice = (next: boolean) => {
    setVoiceEnabled(next);
    setAutoplayBlocked(false);
    try {
      window.localStorage.setItem('kestrel_voice_enabled', String(next));
    } catch {
      // ignore
    }
    if (!next) {
      stopAllAudio();
    } else {
      // Immediately speak the latest teacher beat when turning voice back on!
      const lastTeacher = [...feed].reverse().find((m) => m.role === 'teacher');
      if (lastTeacher) {
        startNarratedBeat(lastTeacher, { forceVoice: true });
      }
    }
  };

  const handleReplayLatest = () => {
    setPacingMenuOpen(false);
    setAutoplayBlocked(false);
    onPausedChange(false);
    const lastTeacher = [...feed].reverse().find((m) => m.role === 'teacher');
    if (lastTeacher) {
      if (!voiceEnabled) {
        setVoiceEnabled(true);
        try {
          window.localStorage.setItem('kestrel_voice_enabled', 'true');
        } catch {
          // ignore
        }
      }
      startNarratedBeat(lastTeacher, { forceVoice: true });
    }
  };

  const markLastTeacherBeatContinued = () => {
    setFeed((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        if (next[i].role === 'teacher') {
          next[i] = { ...next[i], continuedAfter: true };
          break;
        }
      }
      return next;
    });
  };

  const callTeacher = async (opts: PendingTeacherCall, isRetry = false) => {
    if (loading) return;
    userInteractedRef.current = true;
    finishStreamingNow();
    setLoading(true);
    setErrorState(null);
    setToolsMenuOpen(false);
    setPacingMenuOpen(false);
    setPendingBeats([]);

    if (opts.studentBubble && !isRetry) {
      setFeed((prev) => [
        ...prev,
        {
          id: `stu-${Date.now()}`,
          role: 'student',
          content: opts.studentBubble!,
          timestamp: new Date().toISOString(),
        },
      ]);
    }

    const history = feed
      .filter((item) => !item.id.startsWith('intro-'))
      .slice(-6)
      .map((item) => ({
        role: item.role === 'teacher' ? 'assistant' : 'user',
        content: item.content,
      }));

    try {
      const useEvaluate =
        awaitingKnowledgeCheck && opts.mode === 'ask_anything' && Boolean(opts.userMessage);
      const endpoint = useEvaluate
        ? `${tutorialApiPrefix}/evaluate-answer`
        : opts.mode === 'ask_anything' && opts.userMessage
        ? `${tutorialApiPrefix}/ask`
        : `${tutorialApiPrefix}/teach`;

      const canUseStagePrefetch =
        !isRetry &&
        !opts.bypassCache &&
        opts.mode === 'teach_me' &&
        typeof opts.stageIndex === 'number' &&
        !opts.userMessage &&
        !opts.includeCode &&
        !opts.overrideCode &&
        !useEvaluate;

      const prefetchKey = canUseStagePrefetch ? getStagePrefetchKey(opts.stageIndex!) : '';
      const prefetchedPromise = prefetchKey ? stagePrefetchRef.current.get(prefetchKey) : undefined;
      if (prefetchKey && prefetchedPromise) {
        stagePrefetchRef.current.delete(prefetchKey);
      }

      const data = prefetchedPromise
        ? await prefetchedPromise
        : await apiRequest<TeachResponse>(endpoint, {
            method: 'POST',
            body: {
              sessionId,
              courseId,
              courseTitle,
              chapterId,
              topicId,
              topicTitle,
              topicSummary,
              topicDescription,
              subtopicId: activeSubtopic?.id || undefined,
              mode: opts.mode,
              stageIndex: opts.stageIndex,
              languageStyle,
              level,
              message: opts.userMessage,
              question: opts.userMessage,
              answer: useEvaluate ? opts.userMessage : undefined,
              prompt: useEvaluate ? feed[feed.length - 1]?.content?.slice(0, 500) : undefined,
              studentCode: opts.overrideCode ?? (opts.includeCode ? activeCellCode : undefined),
              consoleError:
                opts.overrideError ??
                (opts.includeCode ? lastConsoleError || lastConsoleOutput : undefined),
              history,
              bypassCache: opts.bypassCache,
            },
          });

      if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new ApiError(502, 'The AI Teacher returned an empty response. Please retry.', {
          errorCategory: 'invalid_response',
          requestId: data?.requestId,
          retryable: true,
        });
      }

      setLastFailedCall(null);

      const rawBeats = splitIntoReadingBeats(data.reply);
      const now = Date.now();
      const beatItems: TeacherFeedItem[] = rawBeats.map((beatText, bIdx) => ({
        id: `tch-${now}-${bIdx}`,
        role: 'teacher',
        title: bIdx === 0 ? opts.title || data.stageMeta?.label : undefined,
        stageNumber: bIdx === 0 ? data.stageMeta?.stage ?? opts.stageIndex : undefined,
        mode: data.mode,
        content: beatText,
        sources: bIdx === rawBeats.length - 1 ? data.sources : undefined,
        revisionUsed: data.revisionUsed,
        groundedInOfficialCurriculum: data.groundedInOfficialCurriculum,
        requestId: data.requestId,
        responseTimeMs: data.responseTimeMs,
        structuredContent: bIdx === 0 ? data.structuredContent : undefined,
        timestamp: new Date().toISOString(),
      }));

      const [firstBeat, ...restBeats] = beatItems;
      if (firstBeat) {
        setFeed((prev) => [...prev, firstBeat]);
        setPendingBeats(restBeats);
        startNarratedBeat(firstBeat);
        // Prefetch the next beat's voice OR the entire next stage + its voice so Continue is instant!
        if (restBeats[0]) {
          prefetchBeatAudio(restBeats[0], voiceName);
        }
        const resolvedStage = data.stageMeta?.stage ?? opts.stageIndex;
        if (
          opts.mode === 'teach_me' &&
          typeof resolvedStage === 'number' &&
          resolvedStage < CLASSROOM_STAGES.length &&
          restBeats.length <= 1
        ) {
          const nextHistory = [
            ...history,
            { role: 'assistant', content: data.reply },
          ].slice(-6);
          prefetchStage(resolvedStage + 1, nextHistory);
        }
      }

      if (opts.stageIndex) {
        setStarted(true);
        onStageChange(opts.stageIndex, opts.markStageCompleteOnSuccess);
      }
      if (opts.mode === 'test_knowledge') {
        setAwaitingKnowledgeCheck(true);
      } else if (useEvaluate) {
        setAwaitingKnowledgeCheck(false);
        onMarkStageComplete(currentStage);
        onKnowledgeCheckAnswered?.(currentStage);
      }

      if (data.workspaceSync) {
        onWorkspaceSync(data.workspaceSync);
      }
    } catch (err) {
      setLastFailedCall(opts);
      if (err instanceof ApiError) {
        setErrorState({
          message: err.message,
          category: err.errorCategory,
          requestId: err.requestId,
          retryable: err.retryable,
        });
      } else {
        setErrorState({
          message:
            err instanceof Error
              ? err.message
              : 'Unable to reach AI Teaching Agent right now. Please try again.',
          category: 'network_error',
          retryable: true,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle requests triggered from Right Workspace or Right Utility Rail
  useEffect(() => {
    if (!externalRequest || externalRequest.id === lastExtIdRef.current) return;
    lastExtIdRef.current = externalRequest.id;
    onPausedChange(false);
    callTeacher({
      mode: externalRequest.mode,
      stageIndex: externalRequest.stageIndex ?? currentStage,
      userMessage: externalRequest.prompt || undefined,
      studentBubble: externalRequest.stageIndex ? undefined : externalRequest.title,
      title: externalRequest.title,
      overrideCode: externalRequest.code,
      overrideError: externalRequest.consoleError,
      includeCode: Boolean(externalRequest.code),
    });
  }, [externalRequest]);

  const handleStartTeaching = () => {
    onPausedChange(false);
    setAutoplayBlocked(false);
    markLastTeacherBeatContinued();
    const targetStage = started ? currentStage : 1;
    const meta = CLASSROOM_STAGES[targetStage - 1];
    callTeacher({
      mode: 'teach_me',
      stageIndex: targetStage,
      title: meta.label,
    });
  };

  const handleContinue = () => {
    userInteractedRef.current = true;
    onPausedChange(false);
    setAutoplayBlocked(false);

    if (isStreaming) {
      finishStreamingNow();
      return;
    }

    if (pendingBeats.length > 0) {
      markLastTeacherBeatContinued();
      const [nextBeat, ...remaining] = pendingBeats;
      setPendingBeats(remaining);
      setFeed((prev) => [...prev, nextBeat]);
      startNarratedBeat(nextBeat);
      if (remaining[0]) {
        prefetchBeatAudio(remaining[0], voiceName);
      } else if (currentStage < CLASSROOM_STAGES.length) {
        // Now on the final beat of this stage — prefetch the next stage with full conversation history!
        const nextHistory = [...feed, nextBeat]
          .filter((item) => !item.id.startsWith('intro-'))
          .slice(-6)
          .map((item) => ({
            role: item.role === 'teacher' ? 'assistant' : 'user',
            content: item.content,
          }));
        prefetchStage(currentStage + 1, nextHistory);
      }
      return;
    }

    if (!started) {
      handleStartTeaching();
      return;
    }

    if (currentStage < CLASSROOM_STAGES.length) {
      markLastTeacherBeatContinued();
      const nextStage = currentStage + 1;
      const meta = CLASSROOM_STAGES[nextStage - 1];
      callTeacher({
        mode: 'teach_me',
        stageIndex: nextStage,
        markStageCompleteOnSuccess: currentStage,
        title: meta.label,
      });
    } else {
      onMarkStageComplete(currentStage);
      const currentSubIdx = activeSubtopic
        ? subtopics.findIndex((s) => s.id === activeSubtopic.id)
        : -1;
      if (subtopics.length > 0 && currentSubIdx < subtopics.length - 1) {
        onSelectSubtopic(subtopics[currentSubIdx + 1].id);
      } else if (hasNextConcept && onNextConcept) {
        onNextConcept();
      }
    }
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;
    setQuestion('');
    setAutoplayBlocked(false);
    callTeacher({
      mode: 'ask_anything',
      userMessage: q,
      studentBubble: q,
      includeCode: true,
    });
  };

  const stageMeta =
    CLASSROOM_STAGES[Math.max(0, Math.min(CLASSROOM_STAGES.length - 1, currentStage - 1))];
  const currentStageDone = completedStages.includes(currentStage);

  const continueLabel =
    pendingBeats.length > 0
      ? 'Continue'
      : !started
      ? 'Continue'
      : paused
      ? 'Resume'
      : currentStage < CLASSROOM_STAGES.length
      ? 'Continue'
      : currentStageDone
      ? 'Next Lesson'
      : 'Finish Lesson';

  return (
    <section
      aria-label="AI Teaching Classroom"
      className="h-full flex flex-col bg-white dark:bg-[#050505] text-black dark:text-white overflow-hidden relative"
    >
      {/* ULTRA-CLEAN TOP HEADER (Matches DataCamp Optima + Live Animated Voice Equalizer Button) */}
      <header className="h-14 px-5 sm:px-8 flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to={`/courses/${courseSlug}`}
            aria-label="Back to tutorial overview"
            title="Back to tutorial"
            className="inline-flex items-center gap-1 px-2 py-1 -ml-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>

          <span className="w-px h-4 bg-slate-200 dark:bg-white/10 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenOutline}
            aria-label="Open course outline"
            title="Course Outline"
            className="p-1.5 rounded-lg text-emerald-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <nav aria-label="Lesson breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
            <Link
              to={`/courses/${courseSlug}`}
              className="font-medium text-slate-800 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 truncate max-w-[120px] sm:max-w-[165px] transition-colors"
            >
              {courseTitle}
            </Link>
            <span className="text-slate-300 dark:text-slate-600 shrink-0">/</span>
            <span className="text-slate-500 dark:text-slate-400 truncate">
              {activeSubtopic ? activeSubtopic.title : topicTitle}
            </span>
          </nav>
        </div>

        {/* Optima-Style Live AI Voice Equalizer Control */}
        <div className="flex items-center gap-2 shrink-0">
          {autoplayBlocked && voiceEnabled && (
            <button
              type="button"
              onClick={handleReplayLatest}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
            >
              <Volume2 className="w-3 h-3" />
              Listen
            </button>
          )}

          <div className="relative shrink-0" ref={pacingMenuRef}>
            <button
              type="button"
              onClick={() => setPacingMenuOpen((o) => !o)}
              aria-expanded={pacingMenuOpen}
              aria-label="AI Teacher voice controls"
              title={voiceEnabled ? 'AI Voice Teacher (On)' : 'AI Voice Teacher (Muted)'}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                voiceEnabled
                  ? 'bg-[#991B1B] text-white hover:bg-[#B91C1C]'
                  : 'bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-white/15'
              }`}
            >
              {voiceEnabled ? (
                <span className="inline-flex items-center gap-[2.5px] h-3.5" aria-hidden="true">
                  <span
                    className={`w-[2px] h-2 bg-current rounded-full ${
                      isAudioPlaying ? 'optima-eq-bar' : 'opacity-80'
                    }`}
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className={`w-[2px] h-3.5 bg-current rounded-full ${
                      isAudioPlaying ? 'optima-eq-bar' : 'opacity-95'
                    }`}
                    style={{ animationDelay: '160ms' }}
                  />
                  <span
                    className={`w-[2px] h-2.5 bg-current rounded-full ${
                      isAudioPlaying ? 'optima-eq-bar' : 'opacity-85'
                    }`}
                    style={{ animationDelay: '320ms' }}
                  />
                  <span
                    className={`w-[2px] h-1.5 bg-current rounded-full ${
                      isAudioPlaying ? 'optima-eq-bar' : 'opacity-70'
                    }`}
                    style={{ animationDelay: '480ms' }}
                  />
                </span>
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            </button>

            {pacingMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-3.5 space-y-3.5 z-40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-black dark:text-white flex items-center gap-2">
                    {voiceEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-[#DC2626]" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-neutral-400" />
                    )}
                    AI Voice Teacher
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleVoice(!voiceEnabled)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      voiceEnabled
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {voiceEnabled ? 'On' : 'Muted'}
                  </button>
                </div>

                {/* Natural Gemini Voice Picker */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-white/10">
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                    Instructor Voice
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {VOICE_OPTIONS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVoiceName(v.id)}
                        className={`py-1.5 rounded-md text-[11px] transition-colors ${
                          voiceName === v.id
                            ? 'bg-[#991B1B] text-white font-medium'
                            : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Playback Speed */}
                <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-white/10">
                  <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                    Speaking Speed
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {RATE_OPTIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setVoiceRate(r)}
                        className={`py-1.5 rounded-md text-[11px] font-mono tabular-nums transition-colors ${
                          voiceRate === r
                            ? 'bg-[#991B1B] text-white font-medium'
                            : 'bg-neutral-100 dark:bg-white/[0.08] text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Playback Controls */}
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleReplayLatest}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPausedChange(!paused);
                      setPacingMenuOpen(false);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10"
                  >
                    {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  {isStreaming && (
                    <button
                      type="button"
                      onClick={() => {
                        finishStreamingNow();
                        setPacingMenuOpen(false);
                      }}
                      className="inline-flex items-center justify-center p-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10"
                      title="Show all text"
                      aria-label="Show all text"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* PURE EDITORIAL SERIF STREAMING READING AREA (Audio-Synced Word-by-Word) */}
      <div className="flex-1 min-h-0 relative">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto px-7 sm:px-10 pt-6 pb-20 space-y-10"
        >
          {feed.map((item) => {
            const isItemStreaming = item.id === streamingItemId && isStreaming;

            if (item.role === 'student') {
              return (
                <div key={item.id} className="flex justify-end optima-fade-up">
                  <div className="max-w-[85%] px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-[#171717] border border-neutral-200 dark:border-neutral-800 font-serif text-[15.5px] text-black dark:text-white leading-relaxed">
                    {item.content}
                  </div>
                </div>
              );
            }

            return (
              <div key={item.id} className="space-y-8">
                <article className="max-w-[54ch]">
                  <MarkdownRenderer
                    content={item.content}
                    editorial
                    visibleWordCount={isItemStreaming ? visibleWordCount : undefined}
                    onLoadCode={(code) => onTryCodeInLab(code)}
                  />
                </article>

                {item.continuedAfter && (
                  <div className="flex justify-end">
                    <span className="inline-block px-7 py-2.5 rounded-lg font-serif text-[16px] bg-neutral-100 dark:bg-[#141414] text-neutral-500 dark:text-neutral-400 select-none">
                      Continue
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* Preparing Voice Indicator (Brief moment while Gemini TTS generates audio) */}
          {!loading && audioLoading && (
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 font-serif italic">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#DC2626] shrink-0" />
              <span>AI Teacher is starting to speak...</span>
            </div>
          )}

          {/* Active Right-Aligned Serif Continue Button (Appears smoothly once voice & words finish) */}
          {!loading && !isStreaming && (
            <div className="flex items-center justify-end pt-1 optima-fade-up">
              <button
                type="button"
                disabled={
                  loading ||
                  (started &&
                    pendingBeats.length === 0 &&
                    currentStage >= CLASSROOM_STAGES.length &&
                    currentStageDone &&
                    !hasNextConcept)
                }
                onClick={handleContinue}
                className="px-7 py-2.5 rounded-lg font-serif text-[16px] bg-black hover:bg-[#991B1B] text-white dark:bg-[#B91C1C] dark:hover:bg-[#DC2626] border border-transparent dark:border-white/10 transition-colors disabled:opacity-40 whitespace-nowrap"
              >
                {continueLabel}
              </button>
            </div>
          )}

          {/* Subtle Pause / Skip controls while AI Voice Teacher is speaking */}
          {!loading && isStreaming && !audioLoading && (
            <div className="flex items-center justify-end gap-4 pt-1">
              <button
                type="button"
                onClick={() => onPausedChange(!paused)}
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={finishStreamingNow}
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                Show all
              </button>
            </div>
          )}

          {/* Calm Loading Indicator */}
          {loading && (
            <div className="flex items-center gap-2.5 py-2 text-sm text-slate-400 font-serif italic">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-500 shrink-0" />
              <span>Preparing next part...</span>
            </div>
          )}

          {/* Clean Error Banner with Retry */}
          {errorState && (
            <div
              role="alert"
              className="p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/30 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    {errorState.category
                      ? ERROR_CATEGORY_LABELS[errorState.category]
                      : 'Request Interrupted'}
                  </div>
                  <p className="leading-relaxed opacity-90">{errorState.message}</p>
                </div>
              </div>
              {errorState.retryable && lastFailedCall && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => callTeacher(lastFailedCall, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={feedEndRef} className="h-4" />
        </div>

        {/* Soft Bottom Scroll-Fade Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-[#050505] dark:via-[#050505]/80 dark:to-transparent z-10"
        />

        {/* Subtle Floating "Jump to Latest" Button */}
        {showJumpLatest && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 optima-fade-up">
            <button
              type="button"
              onClick={scrollToLatest}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-black/95 dark:bg-[#991B1B] text-white border border-white/15 shadow-lg backdrop-blur-sm hover:bg-[#991B1B] dark:hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
            >
              <span>Jump to Latest</span>
              <ArrowDown className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* MINIMAL SINGLE-ROW ASK AI BAR + POPOVER ACTIONS */}
      <div className="px-6 sm:px-9 py-3 bg-white dark:bg-[#050505] shrink-0 relative z-20">
        <form onSubmit={handleAskSubmit} className="flex items-center gap-2">
          <div className="relative shrink-0" ref={toolsMenuRef}>
            <button
              type="button"
              onClick={() => setToolsMenuOpen((o) => !o)}
              aria-expanded={toolsMenuOpen}
              aria-label="AI Teacher actions"
              title="Teaching actions"
              className={`p-2 rounded-lg transition-colors ${
                toolsMenuOpen
                  ? 'bg-crimson-50 dark:bg-crimson-500/15 text-[#991B1B] dark:text-[#F87171]'
                  : 'text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
              }`}
            >
              {toolsMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <SlidersHorizontal className="w-4 h-4" />
              )}
            </button>

            {toolsMenuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-56 rounded-xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-1.5 z-40">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    callTeacher({
                      mode: 'teach_me',
                      stageIndex: currentStage,
                      bypassCache: true,
                      userMessage: `Re-explain Stage ${currentStage} (${stageMeta.label}) from a fresh angle with clearer intuition and a clean example.`,
                      studentBubble: 'Explain again',
                      title: stageMeta.label,
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                  Explain Again
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    callTeacher({
                      mode: 'explain_simply',
                      stageIndex: currentStage,
                      userMessage: `Explain Stage ${currentStage} (${stageMeta.label}) of ${activeSubtopic?.title || topicTitle} very simply using an everyday analogy.`,
                      studentBubble: 'Explain simply',
                      title: 'Simple Explanation',
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  Explain Simply
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    const exampleLanguageLabel =
                      tutorialKey === 'cpp'
                        ? 'C++17'
                        : tutorialKey === 'java'
                          ? 'Java'
                          : tutorialKey === 'sql'
                            ? 'SQL'
                            : tutorialKey === 'html'
                              ? 'HTML5'
                              : tutorialKey === 'css'
                                ? 'CSS3'
                                : 'Python';
                    callTeacher({
                      mode: 'ask_anything',
                      stageIndex: currentStage,
                      userMessage: `Give me another practical example for Stage ${currentStage} (${stageMeta.label}) of ${activeSubtopic?.title || topicTitle} with short runnable ${exampleLanguageLabel} code.`,
                      studentBubble: 'Another example',
                      title: 'Another Example',
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                  Another Example
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    callTeacher({
                      mode: 'explain_code',
                      stageIndex: currentStage,
                      userMessage:
                        'Explain the active code cell in my right workspace line by line, including its latest output or error.',
                      studentBubble: 'Explain my code',
                      title: 'Code Walkthrough',
                      includeCode: true,
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <Code2 className="w-3.5 h-3.5 text-slate-400" />
                  Explain Workspace Code
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    callTeacher({
                      mode: 'give_hints',
                      stageIndex: currentStage,
                      userMessage:
                        'Give me a progressive hint related to the current exercise without revealing the full solution.',
                      studentBubble: 'Give me a hint',
                      title: 'Hint',
                      includeCode: true,
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#DC2626]" />
                  Give Hint
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    onPausedChange(false);
                    callTeacher({
                      mode: 'test_knowledge',
                      stageIndex: currentStage,
                      userMessage: `Generate one focused knowledge-check question for Stage ${currentStage} (${stageMeta.label}) of ${activeSubtopic?.title || topicTitle} and wait for my answer.`,
                      studentBubble: 'Test my understanding',
                      title: 'Knowledge Check',
                    });
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-left"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />
                  Test Understanding
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-white/[0.06]" />

                <button
                  type="button"
                  disabled={loading || (currentStage >= CLASSROOM_STAGES.length && !hasNextConcept)}
                  onClick={() => {
                    setToolsMenuOpen(false);
                    handleContinue();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-left disabled:opacity-40"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  Next Concept
                </button>
              </div>
            )}
          </div>

          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={awaitingKnowledgeCheck ? 'Type your answer...' : 'Ask a question...'}
            className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-transparent focus:border-slate-200 dark:focus:border-white/15 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition-colors"
          />

          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label={awaitingKnowledgeCheck ? 'Check Answer' : 'Ask AI Teacher'}
            className="p-2 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 disabled:opacity-30 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
