import { useEffect, useRef, useState } from 'react';
import {
  Captions,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { VideoLearningAsset } from '../../lib/api';

interface VideoLearningViewProps {
  videos: VideoLearningAsset[];
  onAskTeacherAboutVideo: (video: VideoLearningAsset, chapterTitle?: string) => void;
  onTryCodeInLab: (code: string) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function VideoLearningView({
  videos,
  onAskTeacherAboutVideo,
  onTryCodeInLab,
}: VideoLearningViewProps) {
  const video = videos[0];
  const [playing, setPlaying] = useState(false);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [narrationEnabled, setNarrationEnabled] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const chapters = video?.chapters || [];
  const activeChapter = chapters[chapterIdx] || chapters[0];
  const totalSec = Math.max(
    1,
    chapters.reduce((sum, c) => sum + (c.durationSec || 45), 0)
  );

  // Compute cumulative progress across chapters
  const chapterOffsets = chapters.reduce<number[]>((acc, _c, idx) => {
    const prev = idx === 0 ? 0 : acc[idx - 1] + (chapters[idx - 1].durationSec || 45);
    acc.push(prev);
    return acc;
  }, []);

  useEffect(() => {
    setPlaying(false);
    setChapterIdx(0);
    setElapsedSec(0);
  }, [video?.id]);

  const videoSpeakingRef = useRef(false);

  // Smooth timer-driven lesson playback when playing (pure updater)
  useEffect(() => {
    if (!playing || !activeChapter) return undefined;
    const intervalMs = Math.max(200, Math.round(1000 / playbackRate));
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => Math.min(totalSec, prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, activeChapter, playbackRate, totalSec]);

  // Synchronize chapter index and stop at end cleanly outside state updater
  useEffect(() => {
    if (!playing) return;
    if (elapsedSec >= totalSec) {
      setPlaying(false);
      return;
    }
    for (let i = chapters.length - 1; i >= 0; i--) {
      if (elapsedSec >= chapterOffsets[i]) {
        setChapterIdx((prev) => (prev === i ? prev : i));
        break;
      }
    }
  }, [elapsedSec, playing, totalSec, chapters.length, chapterOffsets]);

  // Optional browser speech narration when toggled on (never cancel AI Teacher narration unless this view started speech)
  useEffect(() => {
    if (!narrationEnabled || !playing || !activeChapter) {
      if (videoSpeakingRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        videoSpeakingRef.current = false;
      }
      return undefined;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(activeChapter.narration);
      utter.rate = playbackRate;
      utter.onend = () => {
        videoSpeakingRef.current = false;
      };
      utter.onerror = () => {
        videoSpeakingRef.current = false;
      };
      videoSpeakingRef.current = true;
      window.speechSynthesis.speak(utter);
    }
    return () => {
      if (videoSpeakingRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        videoSpeakingRef.current = false;
      }
    };
  }, [narrationEnabled, playing, activeChapter?.id, playbackRate]);

  if (!video) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        No educational videos configured for this topic.
      </div>
    );
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));

  const toggleFullscreen = () => {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      stageRef.current.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {video.sourceLabel} · {formatTime(totalSec)} · {pct}% watched
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {video.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onAskTeacherAboutVideo(video, activeChapter?.title)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap shrink-0"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Explain Video on Left
        </button>
      </div>

      {/* Video Player Surface */}
      <div
        ref={stageRef}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-white overflow-hidden"
      >
        {video.videoUrl ? (
          <video
            src={video.videoUrl}
            poster={video.posterUrl}
            controls
            className="w-full aspect-video bg-black"
          />
        ) : (
          <div className="relative aspect-video bg-slate-950 flex flex-col justify-between overflow-hidden">
            {activeChapter?.visualUrl && (
              <img
                src={activeChapter.visualUrl}
                alt={activeChapter.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-contain bg-slate-950/90 opacity-90"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-slate-950/60" />

            <div className="relative z-10 p-5 flex items-center justify-between text-xs text-slate-300">
              <span className="font-medium">{activeChapter?.title}</span>
              <span className="font-mono tabular-nums">{activeChapter?.timestamp}</span>
            </div>

            {activeChapter?.codeSnippet && (
              <div className="relative z-10 mx-6 my-auto p-4 rounded-lg bg-slate-950/90 border border-slate-700/80 max-h-48 overflow-auto">
                <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                  {activeChapter.codeSnippet}
                </pre>
                <button
                  type="button"
                  onClick={() => onTryCodeInLab(activeChapter.codeSnippet!)}
                  className="mt-2 px-2.5 py-1 text-[11px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Open Snippet in Code Lab
                </button>
              </div>
            )}

            {showCaptions && activeChapter && (
              <div className="relative z-10 px-6 pb-4">
                <div className="p-3 rounded-lg bg-slate-950/85 border border-slate-800 text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {activeChapter.narration}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Interactive Playback Control Bar */}
        <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 space-y-2">
          <input
            type="range"
            aria-label="Video progress"
            min={0}
            max={totalSec}
            value={elapsedSec}
            onChange={(e) => {
              const sec = Number(e.target.value);
              setElapsedSec(sec);
              for (let i = chapters.length - 1; i >= 0; i--) {
                if (sec >= chapterOffsets[i]) {
                  setChapterIdx(i);
                  break;
                }
              }
            }}
            className="w-full accent-emerald-500 h-1.5 cursor-pointer"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                aria-label="Restart video"
                onClick={() => {
                  setElapsedSec(0);
                  setChapterIdx(0);
                }}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums text-slate-300">
                {formatTime(elapsedSec)} / {formatTime(totalSec)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNarrationEnabled((n) => !n)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border ${
                  narrationEnabled
                    ? 'border-emerald-500 text-emerald-400'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                {narrationEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                Voice
              </button>

              <button
                type="button"
                onClick={() => setShowCaptions((c) => !c)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border ${
                  showCaptions
                    ? 'border-emerald-500 text-emerald-400'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                <Captions className="w-3.5 h-3.5" />
                CC
              </button>

              <select
                aria-label="Playback speed"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-slate-200 font-mono text-xs"
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-label="Toggle fullscreen"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chapter Index */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          Video Chapters
        </h4>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {chapters.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                setChapterIdx(idx);
                setElapsedSec(chapterOffsets[idx] || 0);
              }}
              className={`w-full px-4 py-3 text-left flex items-start justify-between gap-3 transition-colors ${
                idx === chapterIdx
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {ch.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {ch.caption}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                {ch.timestamp}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
