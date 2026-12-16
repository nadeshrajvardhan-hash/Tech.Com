import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const STARTER_PROMPTS = [
  'Explain Python list comprehensions',
  'Write a SQL JOIN query example',
  'Compare C++ vectors vs arrays',
  'What should I study next?',
];

function renderFormattedContent(text: string): React.ReactNode {
  const segments = text.split(/(```[\s\S]*?```)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('```') && seg.endsWith('```')) {
      const inner = seg.slice(3, -3);
      const newlineIdx = inner.indexOf('\n');
      const code = newlineIdx >= 0 ? inner.slice(newlineIdx + 1) : inner;
      return (
        <pre
          key={idx}
          className="my-2 p-2.5 rounded-lg bg-neutral-950 text-neutral-100 border border-neutral-800 font-mono text-xs overflow-x-auto whitespace-pre"
        >
          <code>{code.trimEnd()}</code>
        </pre>
      );
    }
    return (
      <div key={idx} className="whitespace-pre-wrap break-words leading-relaxed">
        {seg.trim()}
      </div>
    );
  });
}

export function ChatbotWidget() {
  const { user, profile, courses, enrollments } = useApp();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const storageKey = `tech_chatbot_${user?.uid || 'guest'}`;

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        setMessages(Array.isArray(parsed) ? parsed : []);
      } else {
        setMessages([]);
      }
    } catch {
      setMessages([]);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore storage write errors
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const enrolledContext = useMemo(() => {
    return enrollments
      .filter((e) => e.itemType === 'course' && e.status === 'active')
      .slice(0, 5)
      .map((e) => {
        const found = courses.find((c) => c.slug === e.itemId);
        return found
          ? {
              title: found.title,
              technology: found.technology,
              progressPercent: e.progressPercent,
            }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [enrollments, courses]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setSending(true);
    setErrorMsg(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);

    try {
      const token = user ? await user.getIdToken().catch(() => null) : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const resp = await fetch('/api/chatbot/message', {
        method: 'POST',
        signal: controller.signal,
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: {
            currentPath: location.pathname,
            displayName: profile?.displayName || user?.displayName || 'Learner',
            learningGoal: profile?.learningGoal || '',
            xp: profile?.xp ?? 0,
            streakDays: profile?.streakDays ?? 1,
            enrolledCourses: enrolledContext,
          },
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Unable to get a response right now.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply!,
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'The chatbot timed out. Please try again.'
          : err instanceof Error
          ? err.message
          : 'Unable to reach chatbot right now.';
      setErrorMsg(msg);
    } finally {
      clearTimeout(timer);
      setSending(false);
    }
  };

  if (!user) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open coding assistant chat"
          className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-sm font-semibold shadow-lg border border-[#7F1D1D] transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Ask Chat</span>
        </button>
      ) : (
        <section
          aria-label="Coding and study chatbot"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[520px] max-h-[78vh] flex flex-col rounded-xl bg-white dark:bg-[#0D0D0D] text-black dark:text-white border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#991B1B] dark:bg-[#7F0D18] text-white flex items-center justify-between gap-3 border-b border-[#7F1D1D]">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold truncate">
                tech.com Study Chatbot
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Coding help, debugging &amp; course guidance
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setErrorMsg(null);
                  }}
                  aria-label="Clear chat history"
                  title="Clear chat"
                  className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-black/25 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-black/25 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAFA] dark:bg-[#050505]"
          >
            {messages.length === 0 ? (
              <div className="space-y-4 py-2">
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  Hi {profile?.displayName || 'there'}. Ask me any question about Python, C++17,
                  Java, SQL, HTML, CSS, debugging errors, or your next study step.
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    Quick Questions
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="text-left px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] text-black dark:text-white transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm ${
                      msg.role === 'user'
                        ? 'bg-[#991B1B] text-white'
                        : 'bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-black dark:text-neutral-100'
                    }`}
                  >
                    {renderFormattedContent(msg.content)}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-3.5 py-2.5 text-xs bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400">
                  Thinking...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-crimson-50 dark:bg-crimson-950/40 border border-crimson-200 dark:border-crimson-900 text-xs text-[#991B1B] dark:text-[#F87171]">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3 bg-white dark:bg-[#0D0D0D] border-t border-neutral-200 dark:border-neutral-800 flex items-end gap-2"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Ask a coding or study question..."
              className="flex-1 resize-none px-3 py-2 text-xs sm:text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-black dark:text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#B91C1C]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="px-3.5 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 inline-flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
