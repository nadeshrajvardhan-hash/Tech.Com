import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { TRACKS } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import type { Difficulty } from '../types';

export function TracksCatalogPage({ mode }: { mode: 'career' | 'skill' }) {
  const { enrollments } = useApp();
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [tech, setTech] = useState('');

  const allTracks = useMemo(
    () => TRACKS.filter((t) => t.type === mode),
    [mode]
  );

  const technologies = useMemo(
    () => Array.from(new Set(allTracks.map((t) => t.technology))),
    [allTracks]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTracks.filter((t) => {
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q) &&
        !t.skills.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (difficulty && t.difficulty !== difficulty) return false;
      if (tech && t.technology !== tech) return false;
      return true;
    });
  }, [allTracks, search, difficulty, tech]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
            {mode === 'career' ? 'Role-Based Learning Paths' : 'Focused Skill Bundles'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            {mode === 'career' ? 'Career Tracks' : 'Skill Tracks'}
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-2xl">
            {mode === 'career'
              ? 'Follow an ordered sequence of interactive courses designed to prepare you for industry analyst, scientist, and engineering roles.'
              : 'Build targeted proficiency in Python, SQL, AI, statistics, and cloud tooling with curated multi-course tracks.'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 self-start">
          <Link
            to="/tracks/career"
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'career'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Career Tracks
          </Link>
          <Link
            to="/tracks/skills"
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'skill'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Skill Tracks
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${mode} tracks or skills...`}
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>
        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Difficulty | '')}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <select
          aria-label="Filter by technology"
          value={tech}
          onChange={(e) => setTech(e.target.value)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
        >
          <option value="">All Technologies</option>
          {technologies.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((track) => {
          const isEnrolled = enrollments.some(
            (e) => e.itemType === 'track' && e.itemId === track.slug
          );
          return (
            <div
              key={track.slug}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors"
            >
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  <span className="text-emerald-700 dark:text-emerald-400">{track.technology}</span>
                  <span className="mx-1.5">·</span>
                  <span>{track.difficulty}</span>
                  <span className="mx-1.5">·</span>
                  <span className="tabular-nums">
                    {track.courseSlugs.length}{' '}
                    {track.courseSlugs.length === 1 ? 'course' : 'courses'}
                  </span>
                  <span className="mx-1.5">·</span>
                  <span className="tabular-nums">{track.durationHours}h</span>
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
                  {track.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {track.description}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  Skills: {track.skills.join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  {track.enrollmentCount.toLocaleString()} enrolled
                </span>
                <Link
                  to={`/tracks/${track.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {isEnrolled ? 'Continue Track' : 'View Track'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TrackDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { courses, enrollments, user, enrollInItem, showToast } = useApp();
  const [enrolling, setEnrolling] = useState(false);

  const track = TRACKS.find((t) => t.slug === slug);
  if (!track) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Track not found</h1>
        <Link to="/tracks/career" className="text-emerald-600 font-semibold">
          Browse Career Tracks
        </Link>
      </div>
    );
  }

  const orderedCourses = track.courseSlugs
    .map((s) => courses.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const trackEnrollment = enrollments.find(
    (e) => e.itemType === 'track' && e.itemId === track.slug
  );

  const completedCoursesCount = orderedCourses.filter((c) =>
    enrollments.some(
      (e) => e.itemType === 'course' && e.itemId === c.slug && e.status === 'completed'
    )
  ).length;
  const trackProgress =
    orderedCourses.length > 0
      ? Math.round((completedCoursesCount / orderedCourses.length) * 100)
      : 0;

  const handleEnrollTrack = async () => {
    if (!user) {
      navigate(`/login?redirect=/tracks/${track.slug}`);
      return;
    }
    setEnrolling(true);
    try {
      await enrollInItem(track.slug, 'track');
      if (orderedCourses[0]) {
        await enrollInItem(orderedCourses[0].slug, 'course');
        navigate(`/courses/${orderedCourses[0].slug}`);
      }
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to enroll in this track right now.'), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 pb-8 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2 capitalize">
          {track.type} Track · {track.difficulty} · {track.durationHours} hours
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-4">
          {track.title}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mb-6">
          {track.description}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={enrolling}
            onClick={handleEnrollTrack}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            {enrolling
              ? 'Enrolling...'
              : trackEnrollment
              ? 'Continue Track'
              : 'Enroll in Track'}
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {trackProgress}% completed ({completedCoursesCount}/{orderedCourses.length} courses)
          </span>
        </div>

        <div className="mt-5 max-w-md h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all"
            style={{ width: `${trackProgress}%` }}
          />
        </div>
      </div>

      {/* Ordered Roadmap */}
      <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-6">
        Ordered learning roadmap
      </h2>
      <div className="space-y-4">
        {orderedCourses.map((course, idx) => {
          const courseEnroll = enrollments.find(
            (e) => e.itemType === 'course' && e.itemId === course.slug
          );
          const isDone = courseEnroll?.status === 'completed';
          return (
            <div
              key={course.slug}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-sm font-semibold shrink-0 ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : `0${idx + 1}`}
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {course.technology} · {course.difficulty} · {course.durationHours}h
                    {courseEnroll ? ` · ${courseEnroll.progressPercent}% complete` : ''}
                  </div>
                  <Link
                    to={`/courses/${course.slug}`}
                    className="font-display text-lg font-semibold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400"
                  >
                    {course.title}
                  </Link>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {course.shortDescription}
                  </p>
                </div>
              </div>
              <Link
                to={`/courses/${course.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {courseEnroll ? 'Continue' : 'Open Course'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
