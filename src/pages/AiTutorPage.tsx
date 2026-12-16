import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AiTeachingPanel, type AiPanelMessage } from '../components/AiTeachingPanel';
import type { TutorMessage } from '../types';

export function AiTutorPage() {
  const [searchParams] = useSearchParams();
  const {
    user,
    publishedCurriculum,
    topicMastery,
    tutorSessions,
    saveTutorSession,
    deleteTutorSession,
  } = useApp();

  const initialCourseId = searchParams.get('course') || '';
  const initialTopicId = searchParams.get('topic') || '';
  const initialSubtopicId = searchParams.get('subtopic') || '';

  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId);
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>(initialSubtopicId);

  const [sessionId, setSessionId] = useState<string>(
    () => `tutor-${Date.now().toString(36)}`
  );
  const [externalMessages, setExternalMessages] = useState<AiPanelMessage[]>([]);

  // Default to first course/topic if none selected via query string
  useEffect(() => {
    if (!selectedCourseId && publishedCurriculum.length > 0) {
      const firstCourse = publishedCurriculum[0];
      setSelectedCourseId(firstCourse.id);
      const firstTopic = firstCourse.chapters[0]?.topics[0];
      if (!selectedTopicId && firstTopic) {
        setSelectedTopicId(firstTopic.id);
      }
    }
  }, [publishedCurriculum, selectedCourseId, selectedTopicId]);

  const selectedCourse = useMemo(
    () =>
      publishedCurriculum.find(
        (c) => c.id === selectedCourseId || c.slug === selectedCourseId
      ) || null,
    [publishedCurriculum, selectedCourseId]
  );

  const allCourseTopics = useMemo(
    () =>
      selectedCourse
        ? selectedCourse.chapters.flatMap((ch) =>
            ch.topics.map((t) => ({ chapterTitle: ch.title, topic: t }))
          )
        : [],
    [selectedCourse]
  );

  const activeTopicEntry = useMemo(
    () =>
      allCourseTopics.find(
        (x) => x.topic.id === selectedTopicId || x.topic.slug === selectedTopicId
      ) || null,
    [allCourseTopics, selectedTopicId]
  );

  const activeSubtopic = useMemo(
    () =>
      activeTopicEntry?.topic.subtopics.find((s) => s.id === selectedSubtopicId) ||
      null,
    [activeTopicEntry, selectedSubtopicId]
  );

  const activeMastery = useMemo(
    () =>
      topicMastery.find((m) => m.topicId === activeTopicEntry?.topic.id) || null,
    [topicMastery, activeTopicEntry]
  );

  const startNewChat = () => {
    setSessionId(`tutor-${Date.now().toString(36)}`);
    setExternalMessages([]);
  };

  const loadSession = (id: string) => {
    const found = tutorSessions.find((s) => s.id === id);
    if (!found) return;
    setSessionId(found.id);
    setExternalMessages(
      (found.messages || []).map((m) => ({
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
      }))
    );
  };

  const handleConversationChange = async (
    msgs: AiPanelMessage[],
    level: 'beginner' | 'intermediate' | 'advanced'
  ) => {
    if (!user || msgs.length === 0) return;
    const title =
      activeTopicEntry?.topic.title || msgs[0]?.content.slice(0, 80) || 'AI Tutor Session';
    const serialized: TutorMessage[] = msgs.slice(-30).map((m) => ({
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
    }));
    try {
      await saveTutorSession(sessionId, title, level, serialized);
    } catch (err) {
      console.error('Failed to persist tutor session:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid lg:grid-cols-12 gap-6 min-h-[78vh]">
        {/* Left Sidebar: Curriculum Context Picker + Saved History */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col space-y-4">
          <button
            type="button"
            onClick={startNewChat}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4" />
            New Session
          </button>

          {/* Curriculum Context Selector */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Curriculum Knowledge Scope
            </p>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Course</label>
              <select
                value={selectedCourse?.id || ''}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedCourseId(nextId);
                  const nextCourse = publishedCurriculum.find((c) => c.id === nextId);
                  const firstTopic = nextCourse?.chapters[0]?.topics[0];
                  setSelectedTopicId(firstTopic?.id || '');
                  setSelectedSubtopicId('');
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              >
                {publishedCurriculum.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Topic</label>
              <select
                value={activeTopicEntry?.topic.id || ''}
                onChange={(e) => {
                  setSelectedTopicId(e.target.value);
                  setSelectedSubtopicId('');
                }}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              >
                {allCourseTopics.map(({ chapterTitle, topic }) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title} ({chapterTitle.split(':')[0]})
                  </option>
                ))}
              </select>
            </div>

            {activeTopicEntry && activeTopicEntry.topic.subtopics.length > 0 && (
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Subtopic (Optional)
                </label>
                <select
                  value={selectedSubtopicId}
                  onChange={(e) => setSelectedSubtopicId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="">All subtopics in topic</option>
                  {activeTopicEntry.topic.subtopics.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Saved Conversation History */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex-1 flex flex-col min-h-0">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Saved History ({tutorSessions.length})
            </div>
            <div className="flex-1 overflow-y-auto space-y-1">
              {!user ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Sign in to persist AI Tutor conversations and adaptive mastery across devices.
                </p>
              ) : tutorSessions.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your saved tutor sessions will appear here.
                </p>
              ) : (
                tutorSessions.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs ${
                      s.id === sessionId
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadSession(s.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{s.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTutorSession(s.id)}
                      aria-label="Delete session"
                      className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Main 9-Mode Curriculum-Grounded AI Teaching Panel */}
        <section className="lg:col-span-9 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[72vh]">
          <AiTeachingPanel
            courseId={selectedCourse?.id}
            courseTitle={selectedCourse?.title}
            chapterTitle={activeTopicEntry?.chapterTitle}
            topicId={activeTopicEntry?.topic.id}
            topicTitle={activeTopicEntry?.topic.title}
            subtopicId={activeSubtopic?.id}
            subtopicTitle={activeSubtopic?.title}
            mastery={activeMastery}
            externalMessages={externalMessages}
            onConversationChange={handleConversationChange}
          />
        </section>
      </div>
    </div>
  );
}
