import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Dumbbell,
  Flame,
  GraduationCap,
  Home,
  Layers,
  LifeBuoy,
  Menu,
  Play,
  Settings,
  SlidersHorizontal,
  Target,
  Terminal,
  Trophy,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, TRACKS } from '../data/catalog';
import { CourseCard } from '../components/CourseCard';
import { PersonalAssistantCard } from '../components/PersonalAssistantCard';
import { UniversalCompilerPanel } from '../components/UniversalCompilerPanel';
import type { CodingLanguage } from '../types';

type HubTab = 'in-progress' | 'compiler' | 'bookmarks' | 'tracks' | 'mastery' | 'analytics';
type ChartMetric = 'minutes' | 'xp';

const DAILY_XP_PRESETS = [
  { label: 'Casual', xp: 100 },
  { label: 'Regular', xp: 250 },
  { label: 'Serious', xp: 500 },
  { label: 'Intense', xp: 1000 },
] as const;

export function DashboardPage() {
  const {
    authReady,
    user,
    profile,
    courses,
    enrollments,
    activityLogs,
    topicMastery,
    publishedCurriculum,
    dailyXpGoal,
    setDailyXpGoal,
    toggleSaveCourse,
    signIn,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const langParam = searchParams.get('lang');
  const resolvedInitialTab: HubTab =
    tabParam === 'compiler' ||
    tabParam === 'bookmarks' ||
    tabParam === 'tracks' ||
    tabParam === 'mastery' ||
    tabParam === 'analytics'
      ? tabParam
      : 'in-progress';
  const resolvedInitialLang: CodingLanguage =
    langParam === 'cpp' ||
    langParam === 'java' ||
    langParam === 'sql' ||
    langParam === 'javascript' ||
    langParam === 'html' ||
    langParam === 'css'
      ? langParam
      : 'python';

  const [activeTab, setActiveTab] = useState<HubTab>(resolvedInitialTab);
  const [compilerLang, setCompilerLang] = useState<CodingLanguage>(resolvedInitialLang);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('minutes');
  const [discoverFilter, setDiscoverFilter] = useState<string>('All');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingXpGoal, setEditingXpGoal] = useState(false);

  useEffect(() => {
    if (
      tabParam === 'in-progress' ||
      tabParam === 'compiler' ||
      tabParam === 'bookmarks' ||
      tabParam === 'tracks' ||
      tabParam === 'mastery' ||
      tabParam === 'analytics'
    ) {
      setActiveTab(tabParam);
    }
    if (
      langParam === 'python' ||
      langParam === 'cpp' ||
      langParam === 'java' ||
      langParam === 'sql' ||
      langParam === 'javascript' ||
      langParam === 'html' ||
      langParam === 'css'
    ) {
      setCompilerLang(langParam);
    }
  }, [tabParam, langParam]);

  const selectHubTab = (tab: HubTab, lang?: CodingLanguage) => {
    setActiveTab(tab);
    if (lang) setCompilerLang(lang);
    const next = new URLSearchParams(searchParams);
    if (tab === 'in-progress') next.delete('tab');
    else next.set('tab', tab);
    if (lang) next.set('lang', lang);
    setSearchParams(next, { replace: true });
  };

  const courseEnrollments = useMemo(
    () => enrollments.filter((e) => e.itemType === 'course'),
    [enrollments]
  );

  const activeCourses = useMemo(
    () =>
      courseEnrollments
        .filter((e) => e.status === 'active')
        .map((e) => ({
          enrollment: e,
          course: courses.find((c) => c.slug === e.itemId),
        }))
        .filter(
          (x): x is { enrollment: typeof x.enrollment; course: NonNullable<typeof x.course> } =>
            Boolean(x.course)
        ),
    [courseEnrollments, courses]
  );

  const completedCount = courseEnrollments.filter((e) => e.status === 'completed').length;

  const enrolledTrackSlugs = useMemo(
    () => new Set(enrollments.filter((e) => e.itemType === 'track').map((e) => e.itemId)),
    [enrollments]
  );

  const enrolledTracks = useMemo(
    () =>
      enrollments
        .filter((e) => e.itemType === 'track')
        .map((e) => TRACKS.find((t) => t.slug === e.itemId))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [enrollments]
  );

  // Build real 7-day activity data (Mon..Sun trailing 7 days) from Firestore activity_logs
  const weeklyChartData = useMemo(() => {
    const days: {
      day: string;
      shortLetter: string;
      iso: string;
      minutes: number;
      xp: number;
      isToday: boolean;
      completed: boolean;
    }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const log = activityLogs.find((l) => l.date === iso);
      const minutes = log?.minutes ?? 0;
      const xp = log?.xpEarned ?? 0;
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
      days.push({
        day: dayLabel,
        shortLetter: dayLabel.slice(0, 1),
        iso,
        minutes,
        xp,
        isToday: i === 0,
        completed: minutes > 0 || xp > 0,
      });
    }
    return days;
  }, [activityLogs]);

  const todayEntry = weeklyChartData[weeklyChartData.length - 1];
  const todayXp = todayEntry?.xp ?? 0;
  const dailyXpPct = Math.min(100, Math.round((todayXp / Math.max(1, dailyXpGoal)) * 100));
  const weeklyMinutesTotal = weeklyChartData.reduce((sum, d) => sum + d.minutes, 0);
  const weeklyXpTotal = weeklyChartData.reduce((sum, d) => sum + d.xp, 0);
  const weeklyGoal = profile?.weeklyGoalMinutes ?? 120;
  const goalPct = Math.min(100, Math.round((weeklyMinutesTotal / Math.max(1, weeklyGoal)) * 100));

  const savedCoursesList = useMemo(
    () => courses.filter((c) => profile?.savedCourses?.includes(c.slug)),
    [courses, profile?.savedCourses]
  );

  const weeklyLeague = useMemo(() => {
    if (weeklyXpTotal >= 1500) return { name: 'Crimson Elite', next: null };
    if (weeklyXpTotal >= 750) return { name: 'Gold League', next: 1500 - weeklyXpTotal };
    if (weeklyXpTotal >= 250) return { name: 'Silver League', next: 750 - weeklyXpTotal };
    return { name: 'Bronze League', next: 250 - weeklyXpTotal };
  }, [weeklyXpTotal]);

  // Primary "Continue Learning" hero course
  const primaryActive = activeCourses[0] || null;
  const secondaryActive = activeCourses.slice(1);

  const primaryNextLesson = useMemo(() => {
    if (!primaryActive) return null;
    const allLessons = primaryActive.course.chapters.flatMap((ch) =>
      ch.lessons.map((l) => ({ ...l, chapterTitle: ch.title }))
    );
    const next =
      allLessons.find((l) => !primaryActive.enrollment.completedLessons.includes(l.id)) ||
      allLessons[0] ||
      null;
    return {
      lesson: next,
      totalLessons: allLessons.length,
      completedLessons: primaryActive.enrollment.completedLessons.length,
    };
  }, [primaryActive]);

  // Starter flagship courses for empty state
  const starterCourses = useMemo(() => {
    const preferred = ['python', 'java', 'sql'];
    const picked = preferred
      .map((kw) =>
        courses.find(
          (c) =>
            c.slug.toLowerCase().includes(kw) || c.technology.toLowerCase().includes(kw)
        )
      )
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (picked.length >= 3) return picked.slice(0, 3);
    return courses.slice(0, 3);
  }, [courses]);

  // Discover / All Courses filtered by Engineering Branch
  const discoverBranchFilters = useMemo(() => {
    const branchNames = CATEGORIES.map((c) => c.name);
    const extraBranches = Array.from(
      new Set(courses.map((c) => c.category).filter((cat) => !branchNames.includes(cat)))
    );
    return ['All', ...branchNames, ...extraBranches];
  }, [courses]);

  const branchCourseCounts = useMemo(() => {
    const counts: Record<string, number> = { All: courses.length };
    for (const c of courses) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    return counts;
  }, [courses]);

  const recommendedCourses = useMemo(() => {
    if (discoverFilter === 'All') {
      return courses;
    }
    return courses.filter(
      (c) => c.category.toLowerCase() === discoverFilter.toLowerCase()
    );
  }, [courses, discoverFilter]);

  const earnedBadges = useMemo(() => {
    const badges: { title: string; detail: string }[] = [];
    if (courseEnrollments.length > 0) {
      badges.push({ title: 'First Enrollment', detail: 'Started your first interactive course' });
    }
    if ((profile?.xp ?? 0) >= 100) {
      badges.push({ title: 'Code Runner', detail: 'Earned 100+ XP from verified exercises' });
    }
    if (completedCount >= 1) {
      badges.push({ title: 'Course Finisher', detail: `Completed ${completedCount} course(s)` });
    }
    if ((profile?.streakDays ?? 0) >= 3) {
      badges.push({ title: 'Consistent Builder', detail: `Maintained a ${profile?.streakDays}-day study streak` });
    }
    if (topicMastery.length >= 3) {
      badges.push({ title: 'Topic Explorer', detail: `Practiced ${topicMastery.length} core curriculum topics` });
    }
    return badges;
  }, [courseEnrollments.length, profile?.xp, profile?.streakDays, completedCount, topicMastery.length]);

  const masteryItems = useMemo(() => {
    const topicLookup = new Map<
      string,
      { title: string; courseSlug: string; courseTitle: string }
    >();
    for (const c of publishedCurriculum) {
      for (const ch of c.chapters) {
        for (const t of ch.topics) {
          topicLookup.set(t.id, { title: t.title, courseSlug: c.slug, courseTitle: c.title });
        }
      }
    }
    for (const c of courses) {
      for (const ch of c.chapters) {
        for (const l of ch.lessons) {
          if (!topicLookup.has(l.id)) {
            topicLookup.set(l.id, { title: l.title, courseSlug: c.slug, courseTitle: c.title });
          }
        }
      }
    }
    return Object.values(topicMastery)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 6)
      .map((m) => {
        const meta = topicLookup.get(m.topicId);
        return {
          ...m,
          topicTitle: meta?.title || m.topicId,
          courseSlug: meta?.courseSlug || m.courseId,
          courseTitle: meta?.courseTitle || m.courseId,
        };
      });
  }, [topicMastery, publishedCurriculum, courses]);

  // Loading Skeleton (matches sidebar + hub proportions)
  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex bg-[#FAFAFA] dark:bg-[#050505]">
        <div className="hidden lg:block w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A] p-5 space-y-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-9 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="flex-1 max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
          <div className="h-36 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          <div className="h-44 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Signed-out Gate
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center mx-auto mb-5">
          <GraduationCap className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-bold text-black dark:text-white mb-3">
          Sign in to open your Learn Hub
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-8 leading-relaxed">
          Track daily XP goals, streaks, active courses, career tracks, practice sprints, and AI tutoring in one place.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors"
        >
          Sign in with Google
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const sidebarSections = [
    {
      label: 'LEARN',
      items: [
        { label: 'Home', to: '/dashboard', icon: Home, active: activeTab !== 'compiler' },
        { label: 'My Progress', to: '/my-learning', icon: BookOpen, active: false },
      ],
    },
    {
      label: 'CATALOG',
      items: [
        { label: 'Courses', to: '/courses', icon: Layers, active: false },
        { label: 'Career Tracks', to: '/tracks/career', icon: Briefcase, active: false },
        { label: 'Skill Tracks', to: '/tracks/skills', icon: Compass, active: false },
        { label: 'Code-Alongs', to: '/code-alongs', icon: Video, active: false },
      ],
    },
    {
      label: 'PRACTICE & LABS',
      items: [
        {
          label: 'Universal Compiler',
          to: '/compiler',
          icon: Terminal,
          active: false,
        },
        { label: 'Daily Practice', to: '/practice', icon: Dumbbell, active: false },
        { label: 'AI Tutor', to: '/ai-tutor', icon: Bot, active: false },
        { label: 'Python Reference', to: '/python-reference', icon: Code2, active: false },
      ],
    },
    {
      label: 'PROFILE',
      items: [
        { label: 'Achievements', to: '/achievements', icon: Trophy, active: false },
        { label: 'Settings', to: '/settings', icon: Settings, active: false },
        { label: 'Contact & Support', to: '/support', icon: LifeBuoy, active: false },
      ],
    },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {sidebarSections.map((section) => (
          <div key={section.label}>
            <div className="px-3 mb-2 text-[11px] font-bold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
              {section.label}
            </div>
            <nav className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      item.active
                        ? 'bg-crimson-50 dark:bg-crimson-950/60 text-[#991B1B] dark:text-[#F87171] font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {item.active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#B91C1C]"
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.active
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Learner Support Card + Summary Strip */}
      <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#080808] space-y-2.5">
        <div className="p-3 rounded-lg bg-gradient-to-br from-[#8B0D1A] to-[#0A0A0A] text-white space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <LifeBuoy className="w-3.5 h-3.5" />
              Need Help?
            </span>
            <span className="font-mono text-white/75">tech.com</span>
          </div>
          <Link
            to="/support"
            onClick={() => setSidebarOpen(false)}
            className="block w-full text-center py-1.5 px-3 rounded-md bg-white text-[#991B1B] hover:bg-neutral-100 text-xs font-bold transition-colors"
          >
            Contact Support
          </Link>
        </div>

        <Link
          to="/profile"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-[#B91C1C] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
            {(profile?.displayName || user.email || 'L')[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-black dark:text-white truncate">
              {profile?.displayName || 'Learner'}
            </div>
            <div className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
              {(profile?.xp ?? 0).toLocaleString()} XP · {profile?.streakDays ?? 1}d streak
            </div>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex bg-[#FAFAFA] dark:bg-[#050505] text-black dark:text-white">
      {/* Desktop Left Sidebar Rail (DataCamp Learn Hub architecture) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A] sticky top-16 h-[calc(100vh-4rem)]">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#0A0A0A] border-r border-neutral-200 dark:border-neutral-800 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <span className="font-display font-bold text-base text-black dark:text-white">
                Learn Hub
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-neutral-500 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{SidebarContent}</div>
          </div>
        </div>
      )}

      {/* Main Learn Hub Viewport */}
      <div className="flex-1 min-w-0">
        {/* Mobile Sub-bar to open Learn Hub sidebar */}
        <div className="lg:hidden px-4 py-2.5 bg-white dark:bg-[#0A0A0A] border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900"
          >
            <Menu className="w-4 h-4 text-[#B91C1C]" />
            Learn Menu
          </button>
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] dark:text-[#F87171]">
              <Flame className="w-3.5 h-3.5" />
              {profile?.streakDays ?? 1}d
            </span>
            <span className="font-semibold text-black dark:text-white">
              {(profile?.xp ?? 0).toLocaleString()} XP
            </span>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* TOP ROW: DataCamp-style Greeting + Daily XP / Streak Widget + Weekly Target */}
          <section className="grid lg:grid-cols-12 gap-5">
            {/* Greeting + Daily Streak & 7-Day Dots + Daily XP Bar */}
            <div className="lg:col-span-8 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-black dark:text-white">
                    Hey, {profile?.displayName || 'Learner'}!
                  </h1>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                    {profile?.learningGoal ||
                      'Build daily momentum with interactive Python, Java, SQL, and AI lessons.'}
                  </p>
                </div>

                {!profile?.onboardingCompleted && (
                  <Link
                    to="/onboarding"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#B91C1C] text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:bg-crimson-50 dark:hover:bg-crimson-950/40 whitespace-nowrap shrink-0"
                  >
                    <Target className="w-3.5 h-3.5" />
                    Personalize Goals
                  </Link>
                )}
              </div>

              {/* Streak + 7-Day Indicators + Daily XP Goal Bar */}
              <div className="pt-5 border-t border-neutral-200 dark:border-neutral-800 grid sm:grid-cols-12 gap-5 items-center">
                {/* Daily Streak + 7-Day Activity Dots */}
                <div className="sm:col-span-7 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-11 h-11 rounded-xl bg-crimson-50 dark:bg-crimson-950/60 border border-crimson-200 dark:border-crimson-900/60 flex items-center justify-center">
                      <Flame className="w-5 h-5 text-[#B91C1C] dark:text-[#F87171]" />
                    </div>
                    <div>
                      <div className="font-display text-2xl font-bold leading-none tabular-nums text-black dark:text-white">
                        {profile?.streakDays ?? 1}
                      </div>
                      <div className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                        Day Streak
                      </div>
                    </div>
                  </div>

                  {/* Mon-Sun Streak Dots */}
                  <div className="flex items-center gap-2 sm:pl-4 sm:border-l border-neutral-200 dark:border-neutral-800">
                    {weeklyChartData.map((d) => (
                      <div key={d.iso} className="flex flex-col items-center gap-1">
                        <div
                          title={`${d.day}: ${d.xp} XP, ${d.minutes}m`}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                            d.completed
                              ? 'bg-[#B91C1C] text-white'
                              : d.isToday
                              ? 'border-2 border-[#B91C1C] text-[#B91C1C] dark:text-[#F87171] bg-transparent'
                              : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800'
                          }`}
                        >
                          {d.completed ? <Check className="w-3.5 h-3.5" /> : d.shortLetter}
                        </div>
                        <span
                          className={`text-[10px] font-medium ${
                            d.isToday
                              ? 'text-[#B91C1C] dark:text-[#F87171] font-bold'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {d.day.slice(0, 2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Daily XP Target Progress + Inline Goal Customizer */}
                <div className="sm:col-span-5 space-y-2 sm:pl-4 sm:border-l border-neutral-200 dark:border-neutral-800 relative">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                      <Zap className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />
                      Daily XP Goal
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold tabular-nums text-black dark:text-white">
                        {todayXp} / {dailyXpGoal} XP
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingXpGoal((v) => !v)}
                        title="Customize daily XP goal"
                        className="p-1 rounded text-neutral-500 hover:text-[#B91C1C] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-[#B91C1C] rounded-full transition-all duration-300"
                      style={{ width: `${dailyXpPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-neutral-600 dark:text-neutral-400 tabular-nums">
                    <span>Total: {(profile?.xp ?? 0).toLocaleString()} XP</span>
                    <span>
                      {todayXp >= dailyXpGoal
                        ? 'Daily goal met'
                        : `${dailyXpGoal - todayXp} XP to go`}
                    </span>
                  </div>

                  {editingXpGoal && (
                    <div className="mt-2 p-3 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-black dark:text-white">
                        <span>Choose Daily XP Target</span>
                        <button
                          type="button"
                          onClick={() => setEditingXpGoal(false)}
                          className="text-neutral-500 hover:text-black dark:hover:text-white"
                        >
                          Done
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {DAILY_XP_PRESETS.map((preset) => (
                          <button
                            key={preset.xp}
                            type="button"
                            onClick={() => {
                              setDailyXpGoal(preset.xp);
                              setEditingXpGoal(false);
                            }}
                            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                              dailyXpGoal === preset.xp
                                ? 'bg-[#B91C1C] text-white'
                                : 'bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#B91C1C]'
                            }`}
                          >
                            {preset.label} · {preset.xp}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Card: Weekly Goal, League Tier & Snapshot Stats */}
            <div className="lg:col-span-4 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Weekly Study Goal
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
                    {goalPct}%
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-2xl font-bold tabular-nums text-black dark:text-white">
                    {weeklyMinutesTotal}
                  </span>
                  <span className="text-xs text-neutral-600 dark:text-neutral-400 tabular-nums">
                    / {weeklyGoal} min this week
                  </span>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-[#B91C1C] rounded-full transition-all duration-300"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>

              {/* Weekly XP League Rank Strip */}
              <div className="px-3 py-2 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                  <Trophy className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />
                  {weeklyLeague.name}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-neutral-500">
                  {weeklyLeague.next ? `${weeklyLeague.next} XP to rank up` : 'Top Tier'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-center">
                <div>
                  <div className="font-display text-xl font-bold tabular-nums text-black dark:text-white">
                    {activeCourses.length}
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">Active</div>
                </div>
                <div className="border-x border-neutral-200 dark:border-neutral-800">
                  <div className="font-display text-xl font-bold tabular-nums text-black dark:text-white">
                    {completedCount}
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">Completed</div>
                </div>
                <div>
                  <div className="font-display text-xl font-bold tabular-nums text-black dark:text-white">
                    {topicMastery.length}
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400">Topics</div>
                </div>
              </div>
            </div>
          </section>

          {/* SIGNATURE DATACAMP HERO: "CONTINUE LEARNING" RESUME CARD */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                {primaryActive ? 'Continue Learning' : 'Start Your Learning Path'}
              </h2>
              {primaryActive && (
                <Link
                  to="/my-learning"
                  className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                >
                  All enrolled ({courseEnrollments.length})
                </Link>
              )}
            </div>

            {primaryActive && primaryNextLesson ? (
              <div className="bg-white dark:bg-[#0D0D0D] border-2 border-[#B91C1C]/30 dark:border-[#B91C1C]/50 rounded-xl overflow-hidden">
                <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800">
                  <div
                    className="h-full bg-[#B91C1C] transition-all duration-300"
                    style={{ width: `${primaryActive.enrollment.progressPercent}%` }}
                  />
                </div>
                <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                        {primaryActive.course.technology} Course
                      </span>
                      <span className="text-neutral-400">·</span>
                      <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                        {primaryNextLesson.completedLessons} of {primaryNextLesson.totalLessons}{' '}
                        lessons ({primaryActive.enrollment.progressPercent}%)
                      </span>
                    </div>

                    <Link
                      to={`/courses/${primaryActive.course.slug}`}
                      className="block font-display text-xl sm:text-2xl font-bold text-black dark:text-white hover:text-[#991B1B] dark:hover:text-[#F87171] transition-colors"
                    >
                      {primaryActive.course.title}
                    </Link>

                    {primaryNextLesson.lesson && (
                      <div className="text-sm text-neutral-700 dark:text-neutral-300">
                        <span className="font-semibold text-black dark:text-white">Up next:</span>{' '}
                        {primaryNextLesson.lesson.chapterTitle} — {primaryNextLesson.lesson.title}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      to={`/courses/${primaryActive.course.slug}`}
                      className="px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs sm:text-sm font-semibold text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
                    >
                      Course Outline
                    </Link>
                    {primaryNextLesson.lesson && (
                      <Link
                        to={`/learn/${primaryActive.course.slug}/${primaryNextLesson.lesson.id}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs sm:text-sm font-semibold transition-colors shadow-xs"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Keep Making Progress
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 sm:p-7">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
                  <div>
                    <h3 className="font-display text-xl font-bold text-black dark:text-white">
                      Pick your first hands-on tutorial
                    </h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                      Complete interactive coding exercises to start earning daily XP and build your learning streak.
                    </p>
                  </div>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-sm font-semibold whitespace-nowrap shrink-0"
                  >
                    Browse Full Catalog
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="mt-5 grid md:grid-cols-3 gap-4">
                  {starterCourses.map((c) => (
                    <Link
                      key={c.slug}
                      to={`/courses/${c.slug}`}
                      className="group p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                          {c.technology} · {c.difficulty}
                        </div>
                        <div className="mt-1 font-display text-base font-bold text-black dark:text-white group-hover:text-[#991B1B] dark:group-hover:text-[#F87171]">
                          {c.title}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-black dark:text-white">
                        Start course <ArrowRight className="w-3.5 h-3.5 text-[#B91C1C]" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* AI PERSONAL ASSISTANT: ADAPTIVE DAILY STUDY TASKS */}
          <PersonalAssistantCard
            uid={user.uid}
            profile={profile}
            courses={courses}
            enrollments={enrollments}
            topicMastery={topicMastery}
            todayXp={todayXp}
            dailyXpGoal={dailyXpGoal}
            weeklyMinutes={weeklyMinutesTotal}
            getIdToken={() => user.getIdToken().catch(() => null)}
          />

          {/* DATACAMP LEARN HUB TABS */}
          <section className="space-y-5">
            <div
              role="tablist"
              aria-label="Learn hub sections"
              className="flex items-center gap-1 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto"
            >
              {(
                [
                  { id: 'in-progress', label: 'In Progress', count: activeCourses.length },
                  { id: 'compiler', label: 'Universal Compiler', count: 7 },
                  { id: 'bookmarks', label: 'Bookmarks', count: savedCoursesList.length },
                  { id: 'tracks', label: 'Tracks', count: enrolledTracks.length || TRACKS.length },
                  { id: 'mastery', label: 'Practice & Mastery', count: masteryItems.length },
                  { id: 'analytics', label: 'Analytics & Achievements', count: earnedBadges.length },
                ] as { id: HubTab; label: string; count: number }[]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectHubTab(tab.id)}
                    className={`relative px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-[#991B1B] dark:text-[#F87171]'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {tab.count > 0 && (
                      <span className="ml-1.5 text-xs font-mono tabular-nums opacity-75">
                        ({tab.count})
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#B91C1C]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: IN PROGRESS */}
            {activeTab === 'in-progress' && (
              <div className="space-y-6">
                {secondaryActive.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-4">
                    {secondaryActive.map(({ enrollment, course }) => {
                      const allLessons = course.chapters.flatMap((ch) => ch.lessons);
                      const nextLesson =
                        allLessons.find((l) => !enrollment.completedLessons.includes(l.id)) ||
                        allLessons[0];
                      return (
                        <div
                          key={course.slug}
                          className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                                {course.technology}
                              </span>
                              <span className="font-mono tabular-nums text-neutral-500">
                                {enrollment.completedLessons.length}/{allLessons.length} lessons
                              </span>
                            </div>
                            <Link
                              to={`/courses/${course.slug}`}
                              className="font-display text-base font-bold text-black dark:text-white hover:text-[#991B1B] dark:hover:text-[#F87171]"
                            >
                              {course.title}
                            </Link>
                            <div className="mt-3 flex items-center gap-3">
                              <div className="flex-1 h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#B91C1C] rounded-full"
                                  style={{ width: `${enrollment.progressPercent}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono font-semibold tabular-nums text-neutral-600 dark:text-neutral-400">
                                {enrollment.progressPercent}%
                              </span>
                            </div>
                          </div>

                          {nextLesson && (
                            <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-neutral-800">
                              <span className="text-xs text-neutral-600 dark:text-neutral-400 truncate pr-3">
                                Next: {nextLesson.title}
                              </span>
                              <Link
                                to={`/learn/${course.slug}/${nextLesson.id}`}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold whitespace-nowrap shrink-0"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                Resume
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Practice & Workspace Strip (DataCamp Practice Tools Row) */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      title: '5-Min Daily Practice',
                      desc: 'Sharpen Python, SQL, Java & JS for +100 XP',
                      to: '/practice',
                      icon: Dumbbell,
                      cta: 'Start Sprint',
                    },
                    {
                      title: 'Career & Skill Tracks',
                      desc: 'Follow structured role & language roadmaps',
                      to: '/tracks/career',
                      icon: Compass,
                      cta: 'Browse Tracks',
                    },
                    {
                      title: 'AI Tutor Session',
                      desc: 'Ask questions & get guided explanations',
                      to: '/ai-tutor',
                      icon: Bot,
                      cta: 'Open Tutor',
                    },
                    {
                      title: 'Universal Compiler',
                      desc: 'Run Python, C++17, Java, SQL, JS, HTML5 & CSS3 live',
                      to: '/compiler',
                      icon: Terminal,
                      cta: 'Open Compiler',
                    },
                  ].map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <Link
                        key={tool.title}
                        to={tool.to}
                        className="group p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] rounded-xl flex flex-col justify-between gap-4 transition-colors"
                      >
                        <div>
                          <div className="w-9 h-9 rounded-lg bg-crimson-50 dark:bg-crimson-950/60 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center mb-3">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="font-display text-sm font-bold text-black dark:text-white">
                            {tool.title}
                          </div>
                          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                            {tool.desc}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B] dark:text-[#F87171] group-hover:underline">
                          {tool.cta}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    );
                  })}
                </div>

                {/* Inline Universal Compiler Quick Launcher */}
                <div className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-black dark:text-white flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                      Universal Compiler — Quick Practice by Language
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                      Pick any language to write, compile, and run code right inside your Dashboard.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'python', label: 'Python' },
                        { id: 'cpp', label: 'C++17' },
                        { id: 'java', label: 'Java' },
                        { id: 'sql', label: 'SQL' },
                        { id: 'javascript', label: 'JS' },
                        { id: 'html', label: 'HTML5' },
                        { id: 'css', label: 'CSS3' },
                      ] as { id: CodingLanguage; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectHubTab('compiler', item.id)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] hover:bg-crimson-50/60 dark:hover:bg-crimson-950/30 text-xs font-semibold text-black dark:text-white transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: UNIVERSAL MULTI-LANGUAGE COMPILER */}
            {activeTab === 'compiler' && (
              <UniversalCompilerPanel key={compilerLang} initialLanguage={compilerLang} height={360} />
            )}

            {/* TAB 1B: BOOKMARKS */}
            {activeTab === 'bookmarks' && (
              <div>
                {savedCoursesList.length === 0 ? (
                  <div className="p-10 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl text-center space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-crimson-50 dark:bg-crimson-950/60 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center mx-auto">
                      <Bookmark className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-bold text-black dark:text-white">
                      No bookmarked courses yet
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md mx-auto">
                      Click Bookmark on any course page or inside the classroom to save tutorials to your personal queue.
                    </p>
                    <Link
                      to="/courses"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B]"
                    >
                      Explore Catalog
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-5">
                    {savedCoursesList.map((c) => (
                      <div key={c.slug} className="relative flex flex-col gap-2">
                        <CourseCard course={c} />
                        <button
                          type="button"
                          onClick={() => toggleSaveCourse(c.slug)}
                          className="self-end text-xs font-semibold text-neutral-500 hover:text-[#B91C1C]"
                        >
                          Remove bookmark
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CAREER & SKILL TRACKS */}
            {activeTab === 'tracks' && (
              <div className="grid md:grid-cols-2 gap-4">
                {TRACKS.map((track) => {
                  const isEnrolled = enrolledTrackSlugs.has(track.slug);
                  return (
                    <div
                      key={track.slug}
                      className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span className="font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                            {track.type} Track
                          </span>
                          {isEnrolled && (
                            <span className="inline-flex items-center gap-1 font-semibold text-black dark:text-white">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                              Enrolled
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold text-black dark:text-white">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                          {track.description}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                        <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                          {track.courseSlugs.length} courses · {track.durationHours}h
                        </span>
                        <Link
                          to={`/tracks/${track.slug}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                        >
                          {isEnrolled ? 'Continue Track' : 'View Track'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: PRACTICE & ADAPTIVE MASTERY */}
            {activeTab === 'mastery' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-base font-bold text-black dark:text-white flex items-center gap-2">
                      <Brain className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                      Adaptive Topic Mastery
                    </h3>
                    <Link
                      to="/ai-tutor"
                      className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                    >
                      AI Review Session
                    </Link>
                  </div>

                  {masteryItems.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-semibold text-black dark:text-white mb-1">
                        No mastery records yet
                      </p>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md mx-auto mb-5">
                        Pass coding exercises or AI knowledge checks inside any lesson to build verified skill mastery scores here.
                      </p>
                      <Link
                        to="/courses"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B]"
                      >
                        Start Practicing
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {masteryItems.map((m) => (
                        <div
                          key={m.topicId}
                          className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#141414]"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <Link
                              to={`/learn/${m.courseSlug}/${m.topicId}`}
                              className="text-sm font-semibold text-black dark:text-white hover:text-[#991B1B] dark:hover:text-[#F87171] truncate"
                            >
                              {m.topicTitle}
                            </Link>
                            <span className="text-xs font-mono font-semibold capitalize tabular-nums text-[#991B1B] dark:text-[#F87171] shrink-0">
                              {m.masteryLevel} · {m.masteryScore}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#B91C1C] rounded-full transition-all"
                              style={{ width: `${Math.min(100, Math.max(0, m.masteryScore))}%` }}
                            />
                          </div>
                          <div className="mt-2 flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400">
                            <span className="truncate">{m.courseTitle}</span>
                            <Link
                              to={`/ai-tutor?course=${encodeURIComponent(
                                m.courseSlug
                              )}&topic=${encodeURIComponent(m.topicId)}`}
                              className="font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline shrink-0 ml-2"
                            >
                              Practice with AI
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 space-y-4">
                  <h3 className="font-display text-base font-bold text-black dark:text-white">
                    Daily Practice Shortcuts
                  </h3>
                  <div className="space-y-2.5">
                    <Link
                      to="/practice"
                      className="flex items-center justify-between p-3 rounded-lg border border-[#B91C1C]/40 bg-crimson-50/40 dark:bg-crimson-950/20 hover:border-[#B91C1C] transition-colors"
                    >
                      <div>
                        <div className="text-sm font-semibold text-black dark:text-white">
                          5-Min Daily Coding Sprint
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400">
                          Python, SQL, Java & JS drills
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
                    </Link>
                    <Link
                      to="/tracks/career"
                      className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors"
                    >
                      <div>
                        <div className="text-sm font-semibold text-black dark:text-white">
                          Career &amp; Skill Tracks
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400">
                          Guided multi-course roadmaps
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
                    </Link>
                    <Link
                      to="/python-reference"
                      className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors"
                    >
                      <div>
                        <div className="text-sm font-semibold text-black dark:text-white">
                          Python Reference Drills
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400">
                          16 interactive categories
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
                    </Link>
                    <Link
                      to="/workspace/new"
                      className="flex items-center justify-between p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-[#B91C1C] transition-colors"
                    >
                      <div>
                        <div className="text-sm font-semibold text-black dark:text-white">
                          Blank Code Sandbox
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400">
                          Python, C++, HTML, CSS, SQL &amp; Java
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ANALYTICS, ACHIEVEMENTS & CERTIFICATES */}
            {activeTab === 'analytics' && (
              <div className="grid lg:grid-cols-12 gap-6">
                {/* 7-Day Activity Bar Chart */}
                <div className="lg:col-span-7 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-display text-base font-bold text-black dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171]" />
                        7-Day Learning Activity
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 tabular-nums">
                        {chartMetric === 'minutes'
                          ? `${weeklyMinutesTotal} minutes logged this week`
                          : `${weeklyXpTotal.toLocaleString()} XP earned this week`}
                      </p>
                    </div>
                    <div className="inline-flex p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={() => setChartMetric('minutes')}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          chartMetric === 'minutes'
                            ? 'bg-[#B91C1C] text-white'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        Minutes
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMetric('xp')}
                        className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          chartMetric === 'xp'
                            ? 'bg-[#B91C1C] text-white'
                            : 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white'
                        }`}
                      >
                        XP
                      </button>
                    </div>
                  </div>

                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <BarChart data={weeklyChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#52525233" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#737373" />
                        <YAxis tick={{ fontSize: 12 }} stroke="#737373" width={36} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0a0a0a',
                            border: '1px solid #262626',
                            borderRadius: '8px',
                            color: '#ffffff',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey={chartMetric}
                          name={chartMetric === 'minutes' ? 'Minutes' : 'XP Earned'}
                          fill="#B91C1C"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Achievements & Certificates Stack */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-display text-base font-bold text-black dark:text-white">
                        Achievements
                      </h3>
                      <Link
                        to="/achievements"
                        className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    {earnedBadges.length === 0 ? (
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        Complete your first lesson or practice sprint to unlock achievement milestones.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {earnedBadges.slice(0, 4).map((b) => (
                          <div
                            key={b.title}
                            className="flex items-start gap-2.5 p-2.5 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
                            <div>
                              <div className="text-xs font-semibold text-black dark:text-white">
                                {b.title}
                              </div>
                              <div className="text-[11px] text-neutral-600 dark:text-neutral-400">
                                {b.detail}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* DISCOVER ALL COURSES & BRANCH CORE SKILLS */}
          <section className="pt-2 space-y-5">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-black dark:text-white">
                    Explore Courses &amp; Core Skills
                  </h2>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                    {discoverFilter === 'All'
                      ? `Showing all ${recommendedCourses.length} courses & core skills across every engineering branch.`
                      : `Showing ${recommendedCourses.length} ${discoverFilter} core skill ${
                          recommendedCourses.length === 1 ? 'course' : 'courses'
                        }.`}
                  </p>
                </div>
                <Link
                  to="/courses"
                  className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline whitespace-nowrap"
                >
                  Open full catalog →
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800">
                {discoverBranchFilters.map((branch) => {
                  const count = branchCourseCounts[branch] ?? 0;
                  const active = discoverFilter === branch;
                  return (
                    <button
                      key={branch}
                      type="button"
                      onClick={() => setDiscoverFilter(branch)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#B91C1C] text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white'
                      }`}
                    >
                      <span>{branch}</span>
                      <span
                        className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendedCourses.map((c) => (
                <CourseCard key={c.slug} course={c} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
