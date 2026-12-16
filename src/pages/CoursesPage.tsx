import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import { CATEGORIES } from '../data/catalog';
import type { Difficulty } from '../types';

const DURATIONS = [
  { id: 'all', label: 'Any duration' },
  { id: 'short', label: 'Under 10 hours' },
  { id: 'medium', label: '10 – 20 hours' },
  { id: 'long', label: 'Over 20 hours' },
];

const PAGE_SIZE = 36;

export function CoursesPage() {
  const { slug: categorySlug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { courses } = useApp();

  const activeCategoryFromRoute = useMemo(() => {
    if (!categorySlug) return '';
    return CATEGORIES.find((c) => c.slug === categorySlug)?.name || '';
  }, [categorySlug]);

  const queryText = searchParams.get('q') || '';
  const selectedCategory = searchParams.get('category') || activeCategoryFromRoute;
  const selectedDifficulty = (searchParams.get('difficulty') as Difficulty | '') || '';
  const selectedDuration = searchParams.get('duration') || 'all';
  const sortBy = searchParams.get('sort') || 'popular';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');

    if (key === 'category' && categorySlug) {
      const qs = next.toString();
      navigate(qs ? `/courses?${qs}` : '/courses', { replace: true });
      return;
    }

    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    if (categorySlug) {
      navigate('/courses', { replace: true });
      return;
    }
    setSearchParams({}, { replace: true });
  };

  const branchCounts = useMemo(() => {
    const counts: Record<string, number> = { '': courses.length };
    for (const c of courses) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    return counts;
  }, [courses]);

  const activeBranchInfo = useMemo(
    () => CATEGORIES.find((c) => c.name.toLowerCase() === selectedCategory.toLowerCase()) || null,
    [selectedCategory]
  );

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = courses.filter((c) => {
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !c.technology.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q) &&
        !c.skills.some((s) => s.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (selectedCategory && c.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (selectedDifficulty && c.difficulty !== selectedDifficulty) {
        return false;
      }
      if (selectedDuration === 'short' && c.durationHours >= 10) return false;
      if (selectedDuration === 'medium' && (c.durationHours < 10 || c.durationHours > 20)) return false;
      if (selectedDuration === 'long' && c.durationHours <= 20) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'popular') {
      sorted.sort((a, b) => b.enrollmentCount - a.enrollmentCount);
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
    } else if (sortBy === 'shortest') {
      sorted.sort((a, b) => a.durationHours - b.durationHours);
    } else if (sortBy === 'longest') {
      sorted.sort((a, b) => b.durationHours - a.durationHours);
    }
    return sorted;
  }, [
    courses,
    queryText,
    selectedCategory,
    selectedDifficulty,
    selectedDuration,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasActiveFilters = Boolean(
    queryText || selectedCategory || selectedDifficulty || selectedDuration !== 'all'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171] mb-2">
          Course &amp; Core Skill Catalog
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white">
          {selectedCategory
            ? `${selectedCategory} Core Skills & Courses`
            : 'Explore all engineering branches & skills'}
        </h1>
        <p className="mt-2 text-neutral-600 dark:text-neutral-400 max-w-3xl">
          {activeBranchInfo
            ? `${activeBranchInfo.fullName} — ${activeBranchInfo.description}`
            : 'Browse every full interactive tutorial and branch-specific core skill organized across CSE, CSE-AIML, CSE-DS, CSA, ECE / Core, and IT / Software.'}
        </p>
      </div>

      {/* Engineering Branch Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 mb-6 p-2 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => updateParam('category', '')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            !selectedCategory
              ? 'bg-[#B91C1C] text-white'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
          }`}
        >
          <span>All Branches</span>
          <span
            className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
              !selectedCategory
                ? 'bg-white/20 text-white'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {branchCounts[''] ?? 0}
          </span>
        </button>

        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory.toLowerCase() === cat.name.toLowerCase();
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => updateParam('category', cat.name)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {branchCounts[cat.name] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top Search + Sort Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={queryText}
            onChange={(e) => updateParam('q', e.target.value)}
            placeholder="Search by course, branch (CSE, CSE-AIML, CSA), or core skill..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] text-black dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/40"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <select
            aria-label="Sort courses"
            value={sortBy}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/40"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="newest">Sort: Newest</option>
            <option value="shortest">Sort: Shortest Duration</option>
            <option value="longest">Sort: Longest Duration</option>
          </select>

          <div className="inline-flex p-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md ${
                viewMode === 'grid'
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-md ${
                viewMode === 'list'
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-neutral-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Sidebar + Grid Layout */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-black dark:text-white">
              Filters
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#991B1B] dark:text-[#F87171] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          {/* Engineering Branch */}
          <div>
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2.5">
              Engineering Branch
            </h3>
            <select
              aria-label="Filter by engineering branch"
              value={selectedCategory}
              onChange={(e) => updateParam('category', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#141414] text-black dark:text-white"
            >
              <option value="">All Branches ({branchCounts[''] ?? 0})</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.name}>
                  {cat.name} — {cat.fullName} ({branchCounts[cat.name] ?? 0})
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2.5">
              Difficulty
            </h3>
            <div className="space-y-1.5">
              {(['', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl || 'all'}
                  type="button"
                  onClick={() => updateParam('difficulty', lvl)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedDifficulty === lvl
                      ? 'bg-[#B91C1C]/10 dark:bg-[#B91C1C]/20 text-[#991B1B] dark:text-[#F87171] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  {lvl || 'All Levels'}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2.5">
              Estimated Duration
            </h3>
            <div className="space-y-1.5">
              {DURATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => updateParam('duration', d.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedDuration === d.id
                      ? 'bg-[#B91C1C]/10 dark:bg-[#B91C1C]/20 text-[#991B1B] dark:text-[#F87171] font-semibold'
                      : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Course Results */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-5 text-sm text-neutral-500 dark:text-neutral-400">
            <span className="tabular-nums">
              Showing {paginated.length} of {filtered.length} courses
            </span>
          </div>

          {paginated.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl">
              <p className="font-display text-lg font-semibold text-black dark:text-white mb-2">
                No courses match those filters
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
                Try clearing a filter or broadening your search keyword.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B]"
              >
                Reset All Filters
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid sm:grid-cols-2 gap-6">
              {paginated.map((course) => (
                <CourseCard key={course.slug} course={course} layout="grid" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {paginated.map((course) => (
                <CourseCard key={course.slug} course={course} layout="list" />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateParam('page', String(p))}
                  className={`w-10 h-10 rounded-lg text-sm font-semibold tabular-nums transition-colors ${
                    safePage === p
                      ? 'bg-[#B91C1C] text-white'
                      : 'bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
