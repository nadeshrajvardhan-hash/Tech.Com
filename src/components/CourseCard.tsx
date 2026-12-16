import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, CheckCircle2 } from 'lucide-react';
import type { Course } from '../types';
import { useApp } from '../context/AppContext';
import { CourseSubjectArtwork } from './CourseSubjectArtwork';

interface CourseCardProps {
  course: Course;
  layout?: 'grid' | 'list';
}

export function CourseCard({ course, layout = 'grid' }: CourseCardProps) {
  const { enrollments, profile, toggleSaveCourse } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const enrollment = enrollments.find(
    (e) => e.itemType === 'course' && e.itemId === course.slug
  );
  const isSaved = profile?.savedCourses?.includes(course.slug) ?? false;
  const totalChapters = course.chapters.length;
  const totalLessons = course.chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);
  const plannedChapterCount = course.plannedTopics?.length ?? 5;
  const coreSkills = course.skills.slice(0, 3);
  const showRasterImage = Boolean(course.image) && !imgFailed;

  const durationLabel = course.isShowcase
    ? '10 min preview'
    : `${course.durationHours} hr`;

  const footerMetrics = course.isShowcase
    ? `1 preview lab · ${plannedChapterCount} planned chapters`
    : `${totalChapters} chapters · ${totalLessons} exercises`;

  if (layout === 'list') {
    return (
      <div className="group flex flex-col sm:flex-row sm:items-center justify-between gap-6 p-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl hover:border-[#B91C1C] dark:hover:border-[#DC2626] transition-colors">
        <Link
          to={`/courses/${course.slug}`}
          className="hidden sm:block relative w-44 aspect-[16/9] rounded-lg overflow-hidden bg-neutral-100 dark:bg-[#141414] shrink-0"
        >
          {showRasterImage ? (
            <img
              src={course.image}
              alt={course.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <CourseSubjectArtwork course={course} />
          )}
        </Link>

        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">
            <span className="font-semibold text-[#991B1B] dark:text-[#F87171]">
              {course.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-black dark:text-white">
              {course.isShowcase ? 'Core Skill Preview' : 'Course'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{course.technology}</span>
            <span aria-hidden="true">·</span>
            <span>{course.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{durationLabel}</span>
          </div>

          <Link
            to={`/courses/${course.slug}`}
            className="block font-display text-lg font-semibold text-black dark:text-white group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] transition-colors"
          >
            {course.title}
          </Link>

          <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2 max-w-2xl">
            {course.shortDescription}
          </p>

          {coreSkills.length > 0 && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                Skills:
              </span>{' '}
              {coreSkills.join(' · ')}
            </p>
          )}

          <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
            {footerMetrics}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => toggleSaveCourse(course.slug)}
            aria-label={isSaved ? 'Remove saved course' : 'Save course'}
            className={`p-2.5 rounded-lg border transition-colors ${
              isSaved
                ? 'border-[#B91C1C] text-[#991B1B] dark:text-[#F87171] bg-[#B91C1C]/10'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-black dark:hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
          <Link
            to={`/courses/${course.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0"
          >
            {enrollment ? 'Continue' : course.isShowcase ? 'Preview Skill' : 'View Course'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden hover:border-[#B91C1C] dark:hover:border-[#DC2626] transition-colors">
      <Link
        to={`/courses/${course.slug}`}
        className="block relative aspect-[16/9] bg-neutral-950 overflow-hidden"
      >
        {showRasterImage ? (
          <img
            src={course.image}
            alt={course.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <CourseSubjectArtwork
            course={course}
            className="group-hover:scale-[1.02] transition-transform duration-300"
          />
        )}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/55 to-transparent"
          aria-hidden="true"
        />
        <span className="absolute top-3 left-3 px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide bg-black/80 text-white border border-white/15">
          {course.category}
        </span>
      </Link>

      <div className="p-5 flex flex-col flex-1">
        {/* DataCamp-style unboxed metadata kicker */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 truncate">
            <span className="text-[#991B1B] dark:text-[#F87171] font-semibold shrink-0">
              {course.technology}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{course.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums truncate">{durationLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => toggleSaveCourse(course.slug)}
            aria-label={isSaved ? 'Remove saved course' : 'Save course'}
            className="p-1 text-neutral-400 hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors shrink-0"
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <Link
          to={`/courses/${course.slug}`}
          className="font-display text-lg font-semibold text-black dark:text-white group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] transition-colors leading-snug mb-2"
        >
          {course.title}
        </Link>

        {/* Clean 2-line outcome summary without flex-1 breaking line-clamp */}
        <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-2 mb-4">
          {course.shortDescription}
        </p>

        {/* Clean unboxed DataCamp-style Skills section */}
        {coreSkills.length > 0 && (
          <div className="mb-4 pt-3 border-t border-neutral-100 dark:border-neutral-800/80">
            <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
              Skills you&apos;ll gain
            </p>
            <p className="text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed line-clamp-1">
              {coreSkills.join(' · ')}
            </p>
          </div>
        )}

        <div className="mt-auto">
          {enrollment && (
            <div className="mb-3.5">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#991B1B] dark:text-[#F87171] inline-flex items-center gap-1">
                  {enrollment.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {enrollment.status === 'completed' ? 'Completed' : 'In Progress'}
                </span>
                <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {enrollment.progressPercent}%
                </span>
              </div>
              <div className="h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B91C1C] dark:bg-[#DC2626] rounded-full transition-all"
                  style={{ width: `${enrollment.progressPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-3.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums truncate">
              {footerMetrics}
            </span>
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#991B1B] dark:text-[#F87171] hover:text-[#B91C1C] dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {enrollment ? 'Resume' : course.isShowcase ? 'Preview' : 'Start'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
