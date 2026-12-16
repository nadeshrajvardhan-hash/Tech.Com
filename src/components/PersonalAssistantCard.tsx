import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Circle,
  Compass,
  Dumbbell,
  RefreshCw,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type {
  Course,
  EnrollmentRecord,
  UserProfile,
} from '../types';
import type { StudentTopicMasteryRecord } from '../lib/api';

type AssistantTaskCategory =
  | 'Courses'
  | 'Tracks'
  | 'Practice'
  | 'Compiler'
  | 'AI Tutor';

interface AdaptiveDailyTask {
  id: string;
  category: AssistantTaskCategory;
  title: string;
  reason: string;
  xpReward: number;
  estimatedMinutes: number;
  route: string;
}

interface AdaptiveDailyPlanResponse {
  greeting: string;
  summary: string;
  tasks: AdaptiveDailyTask[];
  generatedAt: string;
  date: string;
  provider: 'gemini' | 'anthropic' | 'adaptive-local';
}

interface Props {
  uid: string;
  profile: UserProfile | null;
  courses: Course[];
  enrollments: EnrollmentRecord[];
  topicMastery: StudentTopicMasteryRecord[];
  todayXp: number;
  dailyXpGoal: number;
  weeklyMinutes: number;
  getIdToken: () => Promise<string | null>;
}

const CATEGORY_ICON: Record<AssistantTaskCategory, typeof BookOpen> = {
  Courses: BookOpen,
  Tracks: Compass,
  Practice: Dumbbell,
  Compiler: Terminal,
  'AI Tutor': Bot,
};

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function PersonalAssistantCard({
  uid,
  profile,
  courses,
  enrollments,
  topicMastery,
  todayXp,
  dailyXpGoal,
  weeklyMinutes,
  getIdToken,
}: Props) {
  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }, []);

  const planStorageKey = `tech_assistant_plan_${uid}_${todayIso}`;
  const doneStorageKey = `tech_assistant_done_${uid}_${todayIso}`;

  const [plan, setPlan] = useState<AdaptiveDailyPlanResponse | null>(() =>
    readStoredJson<AdaptiveDailyPlanResponse | null>(planStorageKey, null)
  );
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    readStoredJson<string[]>(doneStorageKey, [])
  );
  const [customFocus, setCustomFocus] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const getIdTokenRef = useRef(getIdToken);
  getIdTokenRef.current = getIdToken;
  const customFocusRef = useRef(customFocus);
  customFocusRef.current = customFocus;
  const completedIdsRef = useRef(completedIds);
  completedIdsRef.current = completedIds;
  const autoFetchedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setPlan(readStoredJson<AdaptiveDailyPlanResponse | null>(planStorageKey, null));
    setCompletedIds(readStoredJson<string[]>(doneStorageKey, []));
    setErrorMsg(null);
  }, [planStorageKey, doneStorageKey]);

  const enrolledSnapshot = useMemo(() => {
    return enrollments
      .filter((e) => e.itemType === 'course' && e.status === 'active')
      .slice(0, 4)
      .map((e) => {
        const course = courses.find((c) => c.slug === e.itemId);
        if (!course) return null;
        const allLessons = course.chapters.flatMap((ch) => ch.lessons);
        const next =
          allLessons.find((l) => !e.completedLessons.includes(l.id)) || allLessons[0];
        return {
          slug: course.slug,
          title: course.title,
          technology: course.technology,
          progressPercent: e.progressPercent,
          nextLessonId: next?.id,
          nextLessonTitle: next?.title,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [enrollments, courses]);

  const weakTopicsSnapshot = useMemo(() => {
    return topicMastery
      .filter((m) => m.masteryScore < 80)
      .sort((a, b) => a.masteryScore - b.masteryScore)
      .slice(0, 4)
      .map((m) => ({
        topicId: m.topicId,
        topicTitle: m.topicId,
        masteryScore: m.masteryScore,
      }));
  }, [topicMastery]);

  const generateOrAdaptPlan = useCallback(
    async (focusOverride?: string) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const token = await getIdTokenRef.current();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (token) headers.Authorization = `Bearer ${token}`;

        const resp = await fetch('/api/assistant/daily-tasks', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            displayName: profile?.displayName || 'Learner',
            xp: profile?.xp ?? 0,
            todayXp,
            dailyXpGoal,
            streakDays: profile?.streakDays ?? 1,
            weeklyMinutes,
            weeklyGoalMinutes: profile?.weeklyGoalMinutes ?? 120,
            learningGoal: profile?.learningGoal || '',
            customFocus: (focusOverride ?? customFocusRef.current).trim(),
            todayDate: todayIso,
            enrolledCourses: enrolledSnapshot,
            weakTopics: weakTopicsSnapshot,
            completedTaskIds: completedIdsRef.current,
          }),
        });

        if (!resp.ok) {
          throw new Error(`Unable to load daily plan (${resp.status}).`);
        }

        const nextPlan = (await resp.json()) as AdaptiveDailyPlanResponse;
        setPlan(nextPlan);
        try {
          localStorage.setItem(planStorageKey, JSON.stringify(nextPlan));
        } catch {
          // Ignore localStorage quota errors
        }
      } catch (err) {
        console.error('Failed to adapt daily tasks:', err);
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Personal Assistant.');
      } finally {
        setLoading(false);
      }
    },
    [
      profile?.displayName,
      profile?.xp,
      profile?.streakDays,
      profile?.weeklyGoalMinutes,
      profile?.learningGoal,
      todayXp,
      dailyXpGoal,
      weeklyMinutes,
      todayIso,
      enrolledSnapshot,
      weakTopicsSnapshot,
      planStorageKey,
    ]
  );

  // Auto-generate daily tasks once per user/date if none exist yet for today
  useEffect(() => {
    if (!plan && !loading && autoFetchedKeyRef.current !== planStorageKey) {
      autoFetchedKeyRef.current = planStorageKey;
      void generateOrAdaptPlan();
    }
  }, [plan, loading, planStorageKey, generateOrAdaptPlan]);

  const toggleTaskDone = (taskId: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId];
      try {
        localStorage.setItem(doneStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const completedCount = plan
    ? plan.tasks.filter((t) => completedIds.includes(t.id)).length
    : 0;

  return (
    <section className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
            <Sparkles className="w-3.5 h-3.5" />
            Personal Assistant · Adaptive Daily Plan
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-black dark:text-white">
            {plan?.greeting || `Today's Study Plan for ${profile?.displayName || 'You'}`}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            {plan?.summary ||
              'Automatically adapts daily tasks across your courses, tracks, daily practice, Universal Compiler, and AI Tutor.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {plan && (
            <span className="text-xs font-mono font-semibold tabular-nums px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-black dark:text-white">
              {completedCount}/{plan.tasks.length} done
            </span>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateOrAdaptPlan()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Adapting...' : 'Adapt Today'}
          </button>
        </div>
      </div>

      {/* Quick Focus Prompt */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void generateOrAdaptPlan(customFocus);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={customFocus}
          onChange={(e) => setCustomFocus(e.target.value)}
          placeholder="Tell your Personal Assistant what to focus on today (e.g. C++ STL, HTML/CSS portfolio, SQL quiz)..."
          className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-black dark:text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#B91C1C]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141414] hover:border-[#B91C1C] text-xs font-semibold text-black dark:text-white transition-colors whitespace-nowrap disabled:opacity-50"
        >
          Update Daily Tasks
        </button>
      </form>

      {/* Task List */}
      {!plan && loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-lg bg-neutral-100 dark:bg-neutral-900 animate-pulse"
            />
          ))}
        </div>
      ) : !plan && errorMsg ? (
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-neutral-600 dark:text-neutral-400">{errorMsg}</p>
          <button
            type="button"
            onClick={() => void generateOrAdaptPlan()}
            className="px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] self-start sm:self-center shrink-0"
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
          {(plan?.tasks || []).map((task) => {
            const done = completedIds.includes(task.id);
            const Icon = CATEGORY_ICON[task.category] || BookOpen;
            return (
              <div
                key={task.id}
                className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  done
                    ? 'bg-neutral-50/70 dark:bg-[#080808] opacity-75'
                    : 'bg-white dark:bg-[#0D0D0D] hover:bg-neutral-50/70 dark:hover:bg-[#121212]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleTaskDone(task.id)}
                    aria-label={done ? 'Mark task incomplete' : 'Mark task complete'}
                    className="mt-0.5 text-[#B91C1C] dark:text-[#F87171] shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5 text-neutral-400 hover:text-[#B91C1C]" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] mb-0.5">
                      <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                        <Icon className="w-3 h-3" />
                        {task.category}
                      </span>
                      <span className="text-neutral-400">·</span>
                      <span className="font-mono tabular-nums text-neutral-500">
                        {task.estimatedMinutes} min · +{task.xpReward} XP
                      </span>
                    </div>
                    <div
                      className={`text-sm font-semibold ${
                        done
                          ? 'line-through text-neutral-500'
                          : 'text-black dark:text-white'
                      }`}
                    >
                      {task.title}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                      {task.reason}
                    </p>
                  </div>
                </div>

                <Link
                  to={task.route}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:border-[#B91C1C] text-xs font-semibold text-black dark:text-white self-start sm:self-center shrink-0 transition-colors"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5 text-[#B91C1C]" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
