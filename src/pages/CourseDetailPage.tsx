import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Lock,
  Play,
  Share2,
  Star,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { LEGACY_SPARSE_COURSE_IDS, useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import { CourseCard } from '../components/CourseCard';
import { CourseSubjectArtwork } from '../components/CourseSubjectArtwork';

export function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const {
    courses,
    curriculumLoaded,
    enrollments,
    user,
    profile,
    enrollInItem,
    toggleSaveCourse,
    showToast,
  } = useApp();
  const [enrolling, setEnrolling] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});

  const course = courses.find((c) => c.slug === slug || c.id === slug);

  useEffect(() => {
    if (!curriculumLoaded || course || !slug) return;
    if (LEGACY_SPARSE_COURSE_IDS.has(slug)) {
      const targetCourse =
        courses.find(
          (c) => c.slug === 'python-programming-masterclass' || c.id === 'python-masterclass'
        ) || courses[0];
      if (targetCourse) {
        navigate(`/courses/${targetCourse.slug}`, { replace: true });
      }
    }
  }, [curriculumLoaded, course, slug, courses, navigate]);

  if (!course && !curriculumLoaded) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <div className="inline-block w-8 h-8 border-2 border-[#B91C1C] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Loading course curriculum...
        </p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Course not found</h1>
        <p className="text-neutral-600 dark:text-neutral-400 mb-6">
          The course you requested does not exist or was removed.
        </p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B]"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const allLessons = course.chapters.flatMap((ch) => ch.lessons);
  const totalCourseXp = allLessons.reduce((sum, l) => sum + (l.xpReward || 50), 0);
  const enrollment = enrollments.find(
    (e) => e.itemType === 'course' && e.itemId === course.slug
  );
  const completedLessons = enrollment?.completedLessons ?? [];
  const nextLesson =
    allLessons.find((l) => !completedLessons.includes(l.id)) || allLessons[0];
  const isSaved = Boolean(profile?.savedCourses?.includes(course.slug));
  const hasPaidPlan = Boolean(profile?.plan && profile.plan !== 'free');

  const allExpanded = course.chapters.every((ch) => openChapters[ch.id] !== false);

  const toggleAllChapters = () => {
    const nextState: Record<string, boolean> = {};
    for (const ch of course.chapters) {
      nextState[ch.id] = !allExpanded;
    }
    setOpenChapters(nextState);
  };

  const handleEnrollOrStart = async () => {
    if (!user) {
      navigate(`/login?redirect=/courses/${course.slug}`);
      return;
    }
    if (enrollment && nextLesson) {
      navigate(`/learn/${course.slug}/${nextLesson.id}`);
      return;
    }
    setEnrolling(true);
    try {
      const ok = await enrollInItem(course.slug, 'course');
      if (ok && allLessons[0]) {
        navigate(`/learn/${course.slug}/${allLessons[0].id}`);
      }
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to enroll in this course right now.'), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!user) {
      navigate(`/login?redirect=/courses/${course.slug}`);
      return;
    }
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      await toggleSaveCourse(course.slug);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to update bookmark right now.'), 'error');
    } finally {
      setSavingBookmark(false);
    }
  };

  const handleShareCourse = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Course link copied to clipboard.', 'success');
    } catch {
      showToast(`Share URL: ${shareUrl}`, 'info');
    }
  };

  const relatedCourses = courses
    .filter(
      (c) =>
        c.slug !== course.slug &&
        (c.category === course.category || c.difficulty === course.difficulty)
    )
    .slice(0, 3);

  return (
    <div>
      {/* DataCamp-Style High-Contrast Crimson & Noir Course Hero Banner */}
      <section className="bg-gradient-to-br from-[#8B0D1A] via-[#991B1B] to-[#0A0A0A] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-xs text-white/70 mb-6">
            <Link to="/" className="hover:text-white transition-colors">
              tech.com
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/courses" className="hover:text-white transition-colors">
              Courses
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-white font-medium truncate">{course.title}</span>
          </nav>

          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/85 mb-3">
                <span className="font-semibold text-white">
                  {course.isShowcase ? 'Core Skill Preview' : 'Interactive Course'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.technology}</span>
                <span aria-hidden="true">·</span>
                <span>{course.difficulty}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight text-balance mb-4">
                {course.title}
              </h1>
              <p className="text-base text-white/85 leading-relaxed max-w-3xl mb-7">
                {course.description}
              </p>

              {/* Key Course Metrics Strip (100% factual for both full courses & skill previews) */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/90 pb-6 border-b border-white/15">
                {course.isShowcase ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Clock className="w-4 h-4 text-white/75" />
                      10 min preview lab
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <BookOpen className="w-4 h-4 text-white/75" />
                      {course.plannedTopics?.length ?? 5} planned chapters
                      {course.plannedDurationHours ? ` (~${course.plannedDurationHours} hr full track)` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold">
                      <Zap className="w-4 h-4 text-white" />
                      +{totalCourseXp.toLocaleString()} XP preview
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Clock className="w-4 h-4 text-white/75" />
                      {course.durationHours} hours
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <BookOpen className="w-4 h-4 text-white/75" />
                      {course.chapters.length} chapters · {allLessons.length} exercises
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold">
                      <Zap className="w-4 h-4 text-white" />
                      +{totalCourseXp.toLocaleString()} XP
                    </span>
                    {course.enrollmentCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Users className="w-4 h-4 text-white/75" />
                        {course.enrollmentCount.toLocaleString()} learners
                      </span>
                    )}
                    {course.rating > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Star className="w-4 h-4 text-white fill-white" />
                        {course.rating.toFixed(1)}
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-sm text-white/85">
                  <UserCheck className="w-4 h-4 text-white shrink-0" />
                  <span>
                    Instructor:{' '}
                    <strong className="text-white font-semibold">
                      {course.instructor.name}
                    </strong>{' '}
                    — {course.instructor.role}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingBookmark}
                    onClick={handleToggleBookmark}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      isSaved
                        ? 'bg-white text-[#991B1B] border-white'
                        : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'Bookmarked' : 'Bookmark'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShareCourse}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/10 text-white border border-white/25 hover:bg-white/20 transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                </div>
              </div>
            </div>

            {/* Enrollment Action Card with Subject Cover */}
            <div className="lg:col-span-4 bg-white dark:bg-[#0D0D0D] text-black dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
              <div className="aspect-[16/9] bg-neutral-950 overflow-hidden border-b border-neutral-200 dark:border-neutral-800">
                {course.image ? (
                  <img
                    src={course.image}
                    alt={course.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <CourseSubjectArtwork course={course} />
                )}
              </div>

              <div className="p-6 space-y-5">
                {enrollment ? (
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#991B1B] dark:text-[#F87171]">Course Progress</span>
                      <span className="font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                        {enrollment.progressPercent}% ({completedLessons.length}/{allLessons.length})
                      </span>
                    </div>
                    <div className="h-2.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#B91C1C] rounded-full transition-all"
                        style={{ width: `${enrollment.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">
                      {course.isShowcase ? 'Interactive Preview Lab Free' : 'Chapter 1 Free'}
                    </span>
                    <span className="font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                      +{totalCourseXp.toLocaleString()} XP
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={enrolling}
                  onClick={handleEnrollOrStart}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:opacity-60 transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {enrolling
                    ? 'Enrolling...'
                    : enrollment
                    ? 'Continue Learning'
                    : course.isShowcase
                    ? 'Launch Preview Lab'
                    : 'Start Course For Free'}
                </button>

                {!user && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center">
                    Sign in with Google to save progress, daily streaks, and XP.
                  </p>
                )}

                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-500 dark:text-neutral-400">Classroom</span>
                    <span className="font-medium text-black dark:text-white">
                      AI Teacher + Live Compiler
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500 dark:text-neutral-400">Prerequisites</span>
                    <span className="font-medium text-black dark:text-white text-right max-w-[180px] truncate">
                      {course.prerequisites[0]}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500 dark:text-neutral-400">Course Access</span>
                    <span className="font-medium text-black dark:text-white">
                      Full Open Access (Free)
                    </span>
                  </div>
                </div>

                <Link
                  to="/support"
                  className="block w-full text-center py-2 px-3 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-semibold text-black dark:text-white hover:border-[#B91C1C] transition-colors"
                >
                  Need help? Contact Support →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Course Content Details */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-12">
          {/* Learning Outcomes */}
          <div>
            <h2 className="font-display text-2xl font-bold text-black dark:text-white mb-5">
              What you will learn
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {course.learningOutcomes.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800"
                >
                  <Check className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
                  <span className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Curriculum */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-black dark:text-white">
                  Course syllabus
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
                  {course.chapters.length} chapters · {allLessons.length} lessons ·{' '}
                  {totalCourseXp.toLocaleString()} XP
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAllChapters}
                className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
              >
                {allExpanded ? 'Collapse all chapters' : 'Expand all chapters'}
              </button>
            </div>

            <div className="space-y-4">
              {course.chapters.map((chapter, chapterIndex) => {
                const isOpen = openChapters[chapter.id] !== false;
                const chapterXp = chapter.lessons.reduce((s, l) => s + (l.xpReward || 50), 0);
                const chapterDone = chapter.lessons.filter((l) =>
                  completedLessons.includes(l.id)
                ).length;

                return (
                  <div
                    key={chapter.id}
                    className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenChapters((prev) => ({
                          ...prev,
                          [chapter.id]: !isOpen,
                        }))
                      }
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900/60 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            Chapter {chapterIndex + 1}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-crimson-50 dark:bg-crimson-950/60 text-[#991B1B] dark:text-[#F87171]">
                            Included Free
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                            · {chapterDone}/{chapter.lessons.length} done · +{chapterXp} XP
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-black dark:text-white">
                          {chapter.title}
                        </h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {chapter.description}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border-t border-neutral-100 dark:border-neutral-800">
                        {chapter.lessons.map((lesson) => {
                          const globalIdx = allLessons.findIndex((l) => l.id === lesson.id);
                          const isDone = completedLessons.includes(lesson.id);
                          const prevLessonDone =
                            globalIdx === 0 ||
                            completedLessons.includes(allLessons[globalIdx - 1].id);
                          const isUnlocked = !enrollment ? globalIdx === 0 : prevLessonDone || isDone;

                          return (
                            <div
                              key={lesson.id}
                              className="px-6 py-3.5 flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0" />
                                ) : isUnlocked ? (
                                  <BookOpen className="w-4 h-4 text-neutral-400 shrink-0" />
                                ) : (
                                  <Lock className="w-4 h-4 text-neutral-400 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-black dark:text-white truncate">
                                    {lesson.title}
                                  </div>
                                  <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                                    {lesson.type === 'interactive'
                                      ? 'Interactive Coding'
                                      : 'Knowledge Check'}{' '}
                                    · {lesson.durationMinutes} min · +{lesson.xpReward} XP
                                  </div>
                                </div>
                              </div>

                              {isUnlocked ? (
                                <Link
                                  to={`/learn/${course.slug}/${lesson.id}`}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline whitespace-nowrap shrink-0"
                                >
                                  {isDone ? 'Review' : 'Start'}
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              ) : (
                                <span className="text-xs text-neutral-400 whitespace-nowrap shrink-0">
                                  Complete previous
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {course.isShowcase && course.plannedTopics && course.plannedTopics.length > 0 && (
              <div className="mt-6 p-6 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-base font-bold text-black dark:text-white">
                    Planned Full Syllabus Roadmap
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {course.plannedTopics.length} upcoming chapters
                    {course.plannedDurationHours ? ` · ~${course.plannedDurationHours} hr target` : ''}
                  </span>
                </div>
                <ol className="space-y-2.5">
                  {course.plannedTopics.map((topic, idx) => (
                    <li
                      key={topic}
                      className="flex items-center gap-3 text-sm text-neutral-700 dark:text-neutral-300"
                    >
                      <span className="font-mono text-xs font-semibold text-[#991B1B] dark:text-[#F87171] w-6 shrink-0 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{topic}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Course FAQs */}
          {course.faq.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-black dark:text-white mb-4">
                Course FAQ
              </h2>
              <div className="space-y-3">
                {course.faq.map((f) => (
                  <div
                    key={f.q}
                    className="p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl"
                  >
                    <h3 className="font-semibold text-sm text-black dark:text-white mb-1.5">
                      {f.q}
                    </h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">{f.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Skills, Prerequisites & Instructor */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <h3 className="font-display text-base font-bold text-black dark:text-white mb-3">
              Skills covered
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {course.skills.join(' · ')}
            </p>
          </div>

          <div className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <h3 className="font-display text-base font-bold text-black dark:text-white mb-3">
              Prerequisites
            </h3>
            <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              {course.prerequisites.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl">
            <h3 className="font-display text-base font-bold text-black dark:text-white mb-3">
              Instructor
            </h3>
            <div className="font-semibold text-black dark:text-white">
              {course.instructor.name}
            </div>
            <div className="text-xs font-medium text-[#991B1B] dark:text-[#F87171] mb-2">
              {course.instructor.role}
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {course.instructor.bio}
            </p>
          </div>
        </aside>
      </div>

      {/* Related Courses */}
      {relatedCourses.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 pt-6 border-t border-neutral-200 dark:border-neutral-800">
          <h2 className="font-display text-2xl font-bold text-black dark:text-white mb-6">
            Related courses on tech.com
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {relatedCourses.map((rc) => (
              <CourseCard key={rc.slug} course={rc} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
