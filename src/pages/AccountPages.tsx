import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Flame,
  LayoutDashboard,
  Lock,
  Play,
  Save,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import { TRACKS } from '../data/catalog';
import { CourseCard } from '../components/CourseCard';
import { ThemeModeSwitch } from '../components/ThemeModeSwitch';

const DAILY_XP_PRESETS = [
  { label: 'Casual', xp: 100 },
  { label: 'Regular', xp: 250 },
  { label: 'Serious', xp: 500 },
  { label: 'Intense', xp: 1000 },
] as const;

export function MyLearningPage() {
  const { user, profile, courses, enrollments, signIn } = useApp();
  const [tab, setTab] = useState<'in-progress' | 'completed' | 'saved' | 'tracks'>('in-progress');

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Sign in to access My Learning</h1>
        <button
          type="button"
          onClick={signIn}
          className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white"
        >
          Sign in
        </button>
      </div>
    );
  }

  const activeCourses = enrollments
    .filter((e) => e.itemType === 'course' && e.status === 'active')
    .map((e) => ({ enrollment: e, course: courses.find((c) => c.slug === e.itemId) }))
    .filter((x): x is { enrollment: typeof x.enrollment; course: NonNullable<typeof x.course> } => Boolean(x.course));

  const completedCourses = enrollments
    .filter((e) => e.itemType === 'course' && e.status === 'completed')
    .map((e) => ({ enrollment: e, course: courses.find((c) => c.slug === e.itemId) }))
    .filter((x): x is { enrollment: typeof x.enrollment; course: NonNullable<typeof x.course> } => Boolean(x.course));

  const savedCourses = courses.filter((c) => profile?.savedCourses?.includes(c.slug));
  const myTracks = enrollments
    .filter((e) => e.itemType === 'track')
    .map((e) => TRACKS.find((t) => t.slug === e.itemId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          My Learning
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Resume active courses, review completed modules, and track saved paths.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'in-progress', label: `In Progress (${activeCourses.length})` },
          { id: 'completed', label: `Completed (${completedCourses.length})` },
          { id: 'saved', label: `Saved (${savedCourses.length})` },
          { id: 'tracks', label: `Tracks (${myTracks.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === t.id
                ? 'bg-[#B91C1C] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'in-progress' && (
        activeCourses.length === 0 ? (
          <div className="p-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              You have no courses currently in progress.
            </p>
            <Link to="/courses" className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white">
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {activeCourses.map(({ enrollment, course }) => {
              const allLessons = course.chapters.flatMap((ch) => ch.lessons);
              const nextLesson = allLessons.find((l) => !enrollment.completedLessons.includes(l.id)) || allLessons[0];
              return (
                <div key={course.slug} className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
                  <div className="text-xs text-[#991B1B] dark:text-[#F87171] font-medium">
                    {course.technology} · {enrollment.progressPercent}% complete
                  </div>
                  <h2 className="font-display text-lg font-bold">{course.title}</h2>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#B91C1C]" style={{ width: `${enrollment.progressPercent}%` }} />
                  </div>
                  {nextLesson && (
                    <Link
                      to={`/learn/${course.slug}/${nextLesson.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#B91C1C] text-white"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Continue: {nextLesson.title}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'completed' && (
        <div className="grid md:grid-cols-3 gap-6">
          {completedCourses.length === 0 ? (
            <p className="text-sm text-slate-500">Complete all lessons in a course to see it listed here.</p>
          ) : (
            completedCourses.map(({ course }) => <CourseCard key={course.slug} course={course} />)
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="grid md:grid-cols-3 gap-6">
          {savedCourses.length === 0 ? (
            <p className="text-sm text-slate-500">Bookmark any course card to save it for later.</p>
          ) : (
            savedCourses.map((course) => <CourseCard key={course.slug} course={course} />)
          )}
        </div>
      )}

      {tab === 'tracks' && (
        <div className="grid md:grid-cols-2 gap-6">
          {myTracks.length === 0 ? (
            <p className="text-sm text-slate-500">Enroll in a Career or Skill Track to monitor roadmap completion here.</p>
          ) : (
            myTracks.map((t) => (
              <Link key={t.slug} to={`/tracks/${t.slug}`} className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-[#B91C1C]">
                <div className="text-xs text-[#991B1B] dark:text-[#F87171] font-medium capitalize mb-1">{t.type} Track</div>
                <h2 className="font-display text-lg font-bold mb-1">{t.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{t.description}</p>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function AchievementsPage() {
  const { profile, enrollments, topicMastery } = useApp();
  const completedCourses = enrollments.filter((e) => e.itemType === 'course' && e.status === 'completed').length;

  const milestones = [
    {
      title: 'First Step',
      desc: 'Enroll in your first interactive course or learning track.',
      unlocked: enrollments.length >= 1,
    },
    {
      title: 'Code Executor',
      desc: 'Earn at least 100 XP by passing browser-executed coding checks.',
      unlocked: (profile?.xp ?? 0) >= 100,
    },
    {
      title: 'Deep Focus (500 XP)',
      desc: 'Accumulate 500+ XP across courses and daily practice sprints.',
      unlocked: (profile?.xp ?? 0) >= 500,
    },
    {
      title: 'Course Finisher',
      desc: 'Complete 100% of lessons inside any course.',
      unlocked: completedCourses >= 1,
    },
    {
      title: 'Consistent Learner',
      desc: 'Maintain an active 3-day or longer study streak.',
      unlocked: (profile?.streakDays ?? 0) >= 3,
    },
    {
      title: 'Mastery Explorer',
      desc: 'Practice and build mastery across 5 or more curriculum topics.',
      unlocked: topicMastery.length >= 5,
    },
  ];

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] mb-1">
            Milestones & Badges
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Achievements
          </h1>
        </div>
        <span className="text-sm font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {unlockedCount} / {milestones.length} unlocked
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {milestones.map((m) => (
          <div
            key={m.title}
            className={`p-6 rounded-xl border ${
              m.unlocked
                ? 'bg-white dark:bg-slate-900 border-[#B91C1C]/60'
                : 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              {m.unlocked ? (
                <Trophy className="w-5 h-5 text-[#B91C1C] dark:text-[#F87171]" />
              ) : (
                <Lock className="w-5 h-5 text-slate-400" />
              )}
              <span className={`text-xs font-semibold ${m.unlocked ? 'text-[#991B1B] dark:text-[#F87171]' : 'text-slate-400'}`}>
                {m.unlocked ? 'Unlocked' : 'Locked'}
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
              {m.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {m.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * DataCamp-style User Details & Learner Status Page (/status and /profile).
 * Landing page immediately after login/signup before entering Dashboard.
 */
export function ProfilePage() {
  const navigate = useNavigate();
  const {
    user,
    profile,
    courses,
    enrollments,
    activityLogs,
    topicMastery,
    dailyXpGoal,
    setDailyXpGoal,
    updateProfile,
    showToast,
    signIn,
  } = useApp();

  const [editingDetails, setEditingDetails] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile?.displayName || '');
  const [goalDraft, setGoalDraft] = useState(profile?.learningGoal || '');
  const [levelDraft, setLevelDraft] = useState<'Beginner' | 'Intermediate' | 'Advanced'>(
    profile?.skillLevel || 'Beginner'
  );
  const [weeklyMinutesDraft, setWeeklyMinutesDraft] = useState(profile?.weeklyGoalMinutes || 120);
  const [savingDetails, setSavingDetails] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setNameDraft(profile.displayName || '');
    setGoalDraft(profile.learningGoal || '');
    setLevelDraft(profile.skillLevel || 'Beginner');
    setWeeklyMinutesDraft(profile.weeklyGoalMinutes || 120);
    if (!profile.onboardingCompleted) {
      setEditingDetails(true);
    }
  }, [profile?.uid]);

  const enrolledCourseItems = useMemo(
    () =>
      enrollments
        .filter((e) => e.itemType === 'course')
        .map((e) => ({ enrollment: e, course: courses.find((c) => c.slug === e.itemId) }))
        .filter(
          (x): x is { enrollment: typeof x.enrollment; course: NonNullable<typeof x.course> } =>
            Boolean(x.course)
        ),
    [enrollments, courses]
  );

  const completedCoursesCount = useMemo(
    () => enrolledCourseItems.filter((x) => x.enrollment.status === 'completed').length,
    [enrolledCourseItems]
  );

  const enrolledTracks = useMemo(
    () =>
      enrollments
        .filter((e) => e.itemType === 'track')
        .map((e) => TRACKS.find((t) => t.slug === e.itemId))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [enrollments]
  );

  const todayStats = useMemo(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const weekAgo = new Date(now.getTime() - 6 * 86_400_000);
    const weekAgoKey = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    const todayLog = activityLogs.find((l) => l.date === todayKey);
    const weeklyMinutes = activityLogs
      .filter((l) => l.date >= weekAgoKey)
      .reduce((sum, l) => sum + (l.minutes || 0), 0);

    const activeDates = new Set(activityLogs.filter((l) => (l.xpEarned || 0) > 0 || (l.minutes || 0) > 0).map((l) => l.date));
    const sevenDays: Array<{ label: string; active: boolean; date: string }> = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getTime() - offset * 86_400_000);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      sevenDays.push({
        date: iso,
        label: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        active: activeDates.has(iso),
      });
    }

    return {
      todayXp: todayLog?.xpEarned || 0,
      weeklyMinutes,
      sevenDays,
    };
  }, [activityLogs]);

  if (!user || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Sign in to view your status</h1>
        <button type="button" onClick={signIn} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white">
          Sign in
        </button>
      </div>
    );
  }

  const xp = profile.xp || 0;
  const learnerTier =
    xp >= 5000
      ? 'Principal Tier'
      : xp >= 2500
      ? 'Diamond Tier'
      : xp >= 1000
      ? 'Gold Tier'
      : xp >= 300
      ? 'Silver Tier'
      : 'Bronze Tier';

  const providerLabel = user.providerData?.some((p) => p.providerId === 'github.com')
    ? 'GitHub'
    : user.providerData?.some((p) => p.providerId === 'google.com')
    ? 'Google'
    : 'Email';

  const dailyPct = Math.min(100, Math.round((todayStats.todayXp / Math.max(1, dailyXpGoal)) * 100));
  const weeklyPct = Math.min(
    100,
    Math.round((todayStats.weeklyMinutes / Math.max(1, profile.weeklyGoalMinutes || 120)) * 100)
  );

  const unlockedAchievementsCount = [
    enrollments.length >= 1,
    xp >= 100,
    xp >= 500,
    completedCoursesCount >= 1,
    (profile.streakDays ?? 0) >= 3,
    topicMastery.length >= 5,
  ].filter(Boolean).length;

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameDraft.trim()) {
      showToast('Please enter your name.', 'error');
      return;
    }
    setSavingDetails(true);
    try {
      await updateProfile({
        displayName: nameDraft.trim().slice(0, 100),
        learningGoal: goalDraft.trim().slice(0, 200),
        skillLevel: levelDraft,
        weeklyGoalMinutes: Math.max(15, Math.min(4200, Math.round(weeklyMinutesDraft))),
        onboardingCompleted: true,
      });
      setEditingDetails(false);
      showToast('Your user details are updated.', 'success');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to update details.'), 'error');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleGoToDashboard = async () => {
    if (!profile.onboardingCompleted) {
      await updateProfile({ onboardingCompleted: true }).catch(() => {});
    }
    navigate('/dashboard');
  };

  return (
    <div className="bg-[#FAFAFA] dark:bg-[#050505] min-h-[calc(100vh-4rem)] text-black dark:text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Identity & User Details Header Card */}
        <section className="p-6 sm:p-8 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-[#B91C1C] text-white font-display text-2xl font-bold flex items-center justify-center shrink-0">
                {(profile.displayName || profile.email || 'L')[0]?.toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                    Learner Status · {learnerTier}
                  </span>
                  <span className="text-xs text-neutral-400">·</span>
                  <span className="text-xs text-neutral-600 dark:text-neutral-400">
                    Signed in via {providerLabel}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-black dark:text-white">
                  {profile.displayName}
                </h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {profile.email} · {profile.skillLevel} · {profile.role === 'admin' ? 'Administrator' : 'Learner'}
                </p>
                {profile.learningGoal && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 pt-1">
                    Current focus: {profile.learningGoal}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingDetails((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              >
                <Edit3 className="w-4 h-4" />
                {editingDetails ? 'Hide Details Form' : 'Edit Basic Details'}
              </button>
              <button
                type="button"
                onClick={handleGoToDashboard}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inline Basic User Details Form (confirm/update Name & Goal right after login) */}
          {editingDetails && (
            <form
              onSubmit={handleSaveDetails}
              className="pt-6 border-t border-neutral-200 dark:border-neutral-800 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Your Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Skill Level
                </label>
                <select
                  value={levelDraft}
                  onChange={(e) => setLevelDraft(e.target.value as typeof levelDraft)}
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Learning Goal
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  placeholder="e.g., Master Python, SQL & AI"
                  className="w-full px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Weekly Goal (min)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={4200}
                    value={weeklyMinutesDraft}
                    onChange={(e) => setWeeklyMinutesDraft(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-sm font-mono tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingDetails}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black dark:bg-white text-white dark:text-black text-xs font-semibold hover:opacity-90 h-[38px]"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingDetails ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* DataCamp-style Status KPI Cards */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Total XP & Tier */}
          <div className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Trophy className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                Total XP
              </span>
              <span className="font-mono">{learnerTier}</span>
            </div>
            <div className="font-display text-3xl font-bold tabular-nums">
              {xp.toLocaleString()}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {completedCoursesCount} courses completed · {enrolledCourseItems.length} enrolled
            </p>
          </div>

          {/* Daily Streak + 7-Day Dots */}
          <div className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Flame className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                Daily Streak
              </span>
              <span className="font-mono">7-day activity</span>
            </div>
            <div className="font-display text-3xl font-bold tabular-nums">
              {profile.streakDays || 1} {profile.streakDays === 1 ? 'day' : 'days'}
            </div>
            <div className="flex items-center justify-between gap-1 pt-1">
              {todayStats.sevenDays.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      day.active
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily XP Target */}
          <div className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Zap className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                Daily XP Target
              </span>
              <span className="font-mono tabular-nums">
                {todayStats.todayXp} / {dailyXpGoal} XP
              </span>
            </div>
            <div className="font-display text-3xl font-bold tabular-nums">{dailyPct}%</div>
            <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full bg-[#B91C1C] transition-all" style={{ width: `${dailyPct}%` }} />
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              {DAILY_XP_PRESETS.map((p) => (
                <button
                  key={p.xp}
                  type="button"
                  onClick={() => setDailyXpGoal(p.xp)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                    dailyXpGoal === p.xp
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-[#B91C1C]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Weekly Study Goal */}
          <div className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Clock className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                Weekly Study Goal
              </span>
              <span className="font-mono tabular-nums">
                {todayStats.weeklyMinutes} / {profile.weeklyGoalMinutes || 120}m
              </span>
            </div>
            <div className="font-display text-3xl font-bold tabular-nums">{weeklyPct}%</div>
            <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600 transition-all" style={{ width: `${weeklyPct}%` }} />
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {profile.totalMinutes || 0} total lifetime minutes
            </p>
          </div>
        </section>

        {/* Skill & Topic Mastery + Enrolled Courses + Tracks */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Courses & Tracks */}
          <div className="lg:col-span-7 space-y-6">
            <section className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                  Course Progress ({enrolledCourseItems.length})
                </h2>
                <Link
                  to="/courses"
                  className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                >
                  Browse Courses →
                </Link>
              </div>
              {enrolledCourseItems.length === 0 ? (
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  No courses started yet. Explore the catalog or open Dashboard to begin your first interactive lesson.
                </p>
              ) : (
                <div className="space-y-3">
                  {enrolledCourseItems.map(({ enrollment, course }) => (
                    <Link
                      key={course.slug}
                      to={`/courses/${course.slug}`}
                      className="block p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171]">
                            {course.technology} · {course.category}
                          </div>
                          <div className="font-semibold text-sm text-black dark:text-white">
                            {course.title}
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums font-semibold">
                          {enrollment.progressPercent}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#B91C1C]"
                          style={{ width: `${enrollment.progressPercent}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                  Active Learning Tracks ({enrolledTracks.length})
                </h2>
                <Link
                  to="/tracks/career"
                  className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                >
                  Explore Tracks →
                </Link>
              </div>
              {enrolledTracks.length === 0 ? (
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  No career or skill tracks enrolled yet.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {enrolledTracks.map((t) => (
                    <Link
                      key={t.slug}
                      to={`/tracks/${t.slug}`}
                      className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors"
                    >
                      <div className="text-xs font-semibold capitalize text-[#991B1B] dark:text-[#F87171]">
                        {t.type} Track
                      </div>
                      <div className="font-semibold text-sm mt-0.5">{t.title}</div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Topic Mastery & Achievements */}
          <div className="lg:col-span-5 space-y-6">
            <section className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
              <h2 className="font-display text-lg font-bold">
                Skill &amp; Topic Mastery ({topicMastery.length})
              </h2>
              {topicMastery.length === 0 ? (
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  Complete coding exercises and knowledge checks to track topic-by-topic mastery scores here.
                </p>
              ) : (
                <div className="space-y-3">
                  {topicMastery.slice(0, 6).map((tm) => {
                    const matchedLesson = courses
                      .flatMap((c) => c.chapters)
                      .flatMap((ch) => ch.lessons)
                      .find((l) => l.id === tm.topicId);
                    const label = matchedLesson?.title || tm.topicId;
                    return (
                      <div key={tm.topicId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium truncate pr-2">{label}</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {Math.round(tm.masteryScore)}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600"
                            style={{ width: `${Math.min(100, Math.max(0, tm.masteryScore))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                  Achievements ({unlockedAchievementsCount} / 6)
                </h2>
                <Link
                  to="/achievements"
                  className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                >
                  View All →
                </Link>
              </div>
              <div className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-400">
                <span>Milestones unlocked across XP, streaks, and course completions.</span>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { user, profile, theme, updateProfile, showToast, signIn } = useApp();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [learningGoal, setLearningGoal] = useState(profile?.learningGoal || '');
  const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState(profile?.weeklyGoalMinutes || 120);
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile?.notificationsEnabled ?? true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setBio(profile.bio || '');
    setLearningGoal(profile.learningGoal || '');
    setWeeklyGoalMinutes(profile.weeklyGoalMinutes || 120);
    setNotificationsEnabled(profile.notificationsEnabled ?? true);
  }, [profile?.uid]);

  if (!user || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Sign in to manage settings</h1>
        <button type="button" onClick={signIn} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white">
          Sign in
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim().slice(0, 100),
        bio: bio.trim().slice(0, 500),
        learningGoal: learningGoal.trim().slice(0, 200),
        weeklyGoalMinutes: Math.max(15, Math.min(4200, Math.round(weeklyGoalMinutes))),
        notificationsEnabled,
      });
      showToast('Account settings saved.', 'success');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to save account settings.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Account Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your learner profile, study goals, notifications, and appearance.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-7 space-y-6">
        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
            Biography
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your background or what you're building..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Learning Goal
            </label>
            <input
              type="text"
              maxLength={200}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Weekly Study Goal (minutes)
            </label>
            <input
              type="number"
              min={15}
              max={4200}
              value={weeklyGoalMinutes}
              onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Study Reminders &amp; Notifications</div>
            <div className="text-xs text-slate-500">Receive milestone and streak alerts inside tech.com.</div>
          </div>
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#B91C1C]"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Appearance Theme</div>
            <div className="text-xs text-slate-500">Current mode: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</div>
          </div>
          <ThemeModeSwitch variant="surface" />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Platform Access & Email Support */}
      <section className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-crimson-50 dark:bg-crimson-950/60 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                Account Access &amp; Email Support
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                All courses, Daily Practice, the Universal Compiler, and the AI Tutor are enabled for your account. Support email: nadesh.rajvardhan@gmail.com
              </p>
            </div>
          </div>
          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold"
          >
            Email Support
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
