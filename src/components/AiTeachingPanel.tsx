import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Check,
  Copy,
  Layers,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  apiRequest,
  getTutorialApiPrefix,
  TEACHING_MODES,
  type LanguageStyle,
  type StudentTopicMasteryRecord,
  type TeachingMode,
  type TeachResponse,
} from '../lib/api';
import { MarkdownRenderer } from './MarkdownRenderer';

export interface AiPanelMessage {
  role: 'user' | 'assistant';
  content: string;
  mode?: TeachingMode;
  revisionUsed?: number | null;
  grounded?: boolean;
  cached?: boolean;
  sources?: TeachResponse['sources'];
  suggestedFollowUps?: string[];
  recommendedReview?: string[];
  timestamp: string;
}

interface AiTeachingPanelProps {
  courseId?: string;
  courseTitle?: string;
  chapterTitle?: string;
  topicId?: string;
  topicTitle?: string;
  subtopicId?: string;
  subtopicTitle?: string;
  studentCode?: string;
  consoleError?: string;
  mastery?: StudentTopicMasteryRecord | null;
  initialTrigger?: {
    mode: TeachingMode;
    languageStyle?: LanguageStyle;
    prompt?: string;
    nonce: number;
  } | null;
  compact?: boolean;
  onClose?: () => void;
  onLoadCode?: (code: string, language?: string) => void;
  onConversationChange?: (messages: AiPanelMessage[], level: 'beginner' | 'intermediate' | 'advanced') => void;
  externalMessages?: AiPanelMessage[];
}

export function AiTeachingPanel({
  courseId,
  courseTitle,
  chapterTitle,
  topicId,
  topicTitle,
  subtopicId,
  subtopicTitle,
  studentCode,
  consoleError,
  mastery,
  initialTrigger,
  compact = false,
  onClose,
  onLoadCode,
  onConversationChange,
  externalMessages,
}: AiTeachingPanelProps) {
  const [mode, setMode] = useState<TeachingMode>('teach_me');
  const [languageStyle, setLanguageStyle] = useState<LanguageStyle>('standard');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    mastery?.currentLevel || 'intermediate'
  );
  const [messages, setMessages] = useState<AiPanelMessage[]>(externalMessages || []);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const lastHandledNonce = useRef<number>(0);
  const feedContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (externalMessages) {
      setMessages(externalMessages);
    }
  }, [externalMessages]);

  useEffect(() => {
    if (messages.length === 0 && !loading) return;
    const container = feedContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages.length, loading]);

  const invokeAgent = async (params: {
    targetMode: TeachingMode;
    targetStyle?: LanguageStyle;
    userPrompt?: string;
    includeEditorCode?: boolean;
  }) => {
    if (loading) return;
    const activeStyle = params.targetStyle ?? languageStyle;
    const activeMode = params.targetMode;
    setMode(activeMode);
    if (params.targetStyle) setLanguageStyle(params.targetStyle);
    setErrorMsg('');

    const modeMeta = TEACHING_MODES.find((m) => m.id === activeMode);
    const displayPrompt =
      params.userPrompt?.trim() ||
      `${modeMeta?.label || activeMode}${
        activeStyle === 'telugu_english' ? ' (Telugu-English)' : ''
      }${subtopicTitle ? ` — ${subtopicTitle}` : topicTitle ? ` — ${topicTitle}` : ''}`;

    const userMsg: AiPanelMessage = {
      role: 'user',
      content: displayPrompt,
      mode: activeMode,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const apiPrefix = getTutorialApiPrefix({
        courseId,
        courseTitle,
        topicId,
      });
      const useCodeEndpoint =
        activeMode === 'explain_code' && Boolean(studentCode && studentCode.trim());
      const endpoint = useCodeEndpoint
        ? `${apiPrefix}/explain-code`
        : activeMode === 'test_knowledge' && !params.userPrompt
        ? `${apiPrefix}/generate-exercise`
        : `${apiPrefix}/teach`;

      const payload = useCodeEndpoint
        ? {
            courseId,
            topicId,
            subtopicId,
            code: studentCode,
            consoleError,
            question: params.userPrompt,
            languageStyle: activeStyle,
            level,
          }
        : {
            courseId,
            topicId,
            subtopicId,
            mode: activeMode,
            languageStyle: activeStyle,
            level,
            message: params.userPrompt,
            studentCode:
              params.includeEditorCode ||
              activeMode === 'code_with_me' ||
              activeMode === 'give_hints' ||
              activeMode === 'explain_code'
                ? studentCode
                : undefined,
            consoleError: consoleError || undefined,
            history: messages.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          };

      const data = await apiRequest<TeachResponse>(endpoint, {
        method: 'POST',
        body: payload,
      });

      const assistantMsg: AiPanelMessage = {
        role: 'assistant',
        content: data.reply,
        mode: data.mode,
        revisionUsed: data.revisionUsed,
        grounded: data.groundedInOfficialCurriculum,
        cached: data.cached,
        sources: data.sources,
        suggestedFollowUps: data.suggestedFollowUps,
        recommendedReview: data.recommendedReview,
        timestamp: new Date().toISOString(),
      };
      const updated = [...nextHistory, assistantMsg];
      setMessages(updated);
      onConversationChange?.(updated, level);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach AI Teaching Agent.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTrigger && initialTrigger.nonce !== lastHandledNonce.current) {
      lastHandledNonce.current = initialTrigger.nonce;
      invokeAgent({
        targetMode: initialTrigger.mode,
        targetStyle: initialTrigger.languageStyle,
        userPrompt: initialTrigger.prompt,
        includeEditorCode:
          initialTrigger.mode === 'explain_code' ||
          initialTrigger.mode === 'give_hints' ||
          initialTrigger.mode === 'code_with_me',
      });
    }
  }, [initialTrigger]);

  const copyResponse = (text: string, idx: number) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1600);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      {/* Header with active curriculum context */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="font-display text-sm font-bold truncate">
              AI Teaching Agent
            </h2>
            {mastery && (
              <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                Mastery {mastery.masteryScore}%
              </span>
            )}
          </div>
          {topicTitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {courseTitle ? `${courseTitle} · ` : ''}
              {chapterTitle ? `${chapterTitle} · ` : ''}
              <span className="text-slate-800 dark:text-slate-200 font-medium">
                {topicTitle}
              </span>
              {subtopicTitle ? ` › ${subtopicTitle}` : ''}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Teaching Agent"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Selector + Language Style + Level */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2 shrink-0">
        <div className="flex flex-wrap gap-1.5">
          {TEACHING_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={loading}
              title={m.description}
              onClick={() => invokeAgent({ targetMode: m.id })}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                mode === m.id
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500'
              }`}
            >
              {compact ? m.shortLabel : m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1">
            <span className="text-slate-500 dark:text-slate-400 mr-1">Style:</span>
            {(
              [
                { id: 'standard', label: 'Standard' },
                { id: 'simple_english', label: 'Simple English' },
                { id: 'telugu_english', label: 'Telugu-English' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setLanguageStyle(s.id)}
                className={`px-2 py-0.5 rounded border transition-colors ${
                  languageStyle === s.id
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className="text-slate-500 dark:text-slate-400 mr-1">Level:</span>
            {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`px-2 py-0.5 rounded capitalize ${
                  level === lvl
                    ? 'bg-slate-900 dark:bg-slate-700 text-white font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lvl === 'intermediate' ? 'Mid' : lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages Stream */}
      <div ref={feedContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="py-6 space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                Curriculum-Aware Personal Instructor
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {topicTitle
                  ? `Ready to teach "${topicTitle}"${
                      subtopicTitle ? ` (${subtopicTitle})` : ''
                    } using the latest published curriculum revision. Choose any teaching mode above or ask a question below.`
                  : 'Select a course and topic or ask any question about Python, SQL, AI, or Data Science.'}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => invokeAgent({ targetMode: 'teach_me' })}
                className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 transition-colors"
              >
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  14-Step Deep Lesson
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Full structured walkthrough from intro to practical exercise
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  invokeAgent({
                    targetMode: 'explain_simply',
                    targetStyle: 'telugu_english',
                  })
                }
                className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 transition-colors"
              >
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Explain Simply (Telugu-English)
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Conversational Telugu-English analogies with English syntax
                </div>
              </button>
              <button
                type="button"
                onClick={() => invokeAgent({ targetMode: 'test_knowledge' })}
                className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 transition-colors"
              >
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Test My Knowledge
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  MCQs, conceptual questions, and a hands-on coding drill
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  invokeAgent({
                    targetMode: 'code_with_me',
                    includeEditorCode: true,
                  })
                }
                className="text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 transition-colors"
              >
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Code With Me
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Step-by-step live coding coaching using your current editor
                </div>
              </button>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[94%] rounded-xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white text-sm'
                    : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 w-full'
                }`}
              >
                {msg.role === 'assistant' ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400 capitalize">
                          {(msg.mode || 'teach_me').replace(/_/g, ' ')}
                        </span>
                        {msg.grounded && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <BookOpen className="w-3 h-3 text-emerald-600" />
                            Official Curriculum
                            {msg.revisionUsed ? ` v${msg.revisionUsed}` : ''}
                          </span>
                        )}
                        {!msg.grounded && (
                          <span className="text-[#B91C1C] dark:text-[#F87171]">
                            Supplementary Knowledge
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => copyResponse(msg.content, idx)}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    {msg.recommendedReview && msg.recommendedReview.length > 0 && (
                      <div className="mb-3 p-2.5 rounded-lg bg-crimson-50 dark:bg-crimson-950/40 border border-crimson-200 dark:border-crimson-800/60 text-xs text-black dark:text-white flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          Recommended prerequisite review:{' '}
                          <strong>{msg.recommendedReview.join(', ')}</strong>
                        </span>
                      </div>
                    )}

                    <MarkdownRenderer content={msg.content} onLoadCode={onLoadCode} />

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Layers className="w-3 h-3" />
                          Sources:
                        </span>
                        {msg.sources.slice(0, 3).map((src, sIdx) => (
                          <span key={sIdx} className="font-mono">
                            {src.topicTitle}
                            {src.subtopicTitle ? ` › ${src.subtopicTitle}` : ''} (v
                            {src.revisionNumber})
                          </span>
                        ))}
                      </div>
                    )}

                    {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {msg.suggestedFollowUps.map((q) => (
                          <button
                            key={q}
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              invokeAgent({
                                targetMode: 'ask_anything',
                                userPrompt: q,
                              })
                            }
                            className="text-left px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 text-xs text-slate-700 dark:text-slate-300"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Retrieving latest published curriculum & crafting lesson...
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Prompt Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          invokeAgent({
            targetMode: mode === 'teach_me' ? 'ask_anything' : mode,
            userPrompt: input.trim(),
            includeEditorCode: Boolean(studentCode),
          });
        }}
        className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 flex items-end gap-2 shrink-0"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (input.trim()) {
                invokeAgent({
                  targetMode: mode === 'teach_me' ? 'ask_anything' : mode,
                  userPrompt: input.trim(),
                  includeEditorCode: Boolean(studentCode),
                });
              }
            }
          }}
          placeholder="Ask anything about this topic, request a simpler analogy, or ask about your code..."
          className="flex-1 resize-none px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
    </div>
  );
}
