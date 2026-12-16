import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Cpu,
  Database,
  Terminal,
  Bot,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';
import {
  CATEGORIES,
  MEDIA_ASSETS,
  PLATFORM_FAQS,
  TRACKS,
} from '../data/catalog';
import type { Difficulty } from '../types';

export function HomePage() {
  const { courses, user } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<Difficulty>('Beginner');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const totalTopicsCount = courses.reduce(
    (sum, c) => sum + c.chapters.reduce((chSum, ch) => chSum + ch.lessons.length, 0),
    0
  );
  const featuredCourses = (
    courses.filter((c) => c.isFeatured).length > 0
      ? courses.filter((c) => c.isFeatured)
      : courses
  ).slice(0, 4);
  const matchingLevelCourses = courses.filter((c) => c.difficulty === selectedLevel);
  const levelCourses = (
    matchingLevelCourses.length > 0 ? matchingLevelCourses : courses
  ).slice(0, 3);
  const matchingAiCourses = courses.filter(
    (c) => c.category === 'CSE-AIML' || c.technology === 'AI' || c.technology === 'Machine Learning'
  );
  const aiCourses = (matchingAiCourses.length > 0 ? matchingAiCourses : courses).slice(0, 3);
  const careerTracks = TRACKS.filter((t) => t.type === 'career').slice(0, 3);
  const skillTracks = TRACKS.filter((t) => t.type === 'skill').slice(0, 4);

  return (
    <div>
      {/* 1. Crimson Editorial Hero Section */}
      <section className="bg-gradient-to-br from-[#8B0D1A] via-[#991B1B] to-[#1A0406] text-white border-b border-[#5C0D14]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-white/85 mb-4">
                Interactive Python, C++, Java, SQL, HTML &amp; CSS Studio
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-white leading-[1.08] text-balance mb-6">
                Learn by writing and running real code from minute one.
              </h1>
              <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-xl mb-8">
                Master Python, C++, HTML5, CSS3, Java, SQL, and AI engineering through browser-executed lessons, daily coding sprints, the Universal Compiler, structured tracks, and an on-demand AI Tutor.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/signup'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-lg bg-white text-black hover:bg-neutral-100 shadow-sm transition-colors whitespace-nowrap shrink-0"
                >
                  {user ? 'Go to Dashboard' : 'Start Learning Free'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-lg bg-black/80 border border-white/30 text-white hover:bg-black transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Courses
                </Link>
              </div>
              <p className="mt-6 text-xs text-white/80">
                Zero local setup required · Runs Python, C++, HTML, CSS, Java &amp; SQL directly in your browser
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] rounded-xl overflow-hidden border border-white/20 bg-black shadow-2xl">
                <img
                  src={MEDIA_ASSETS.heroStudio}
                  alt="Interactive data science and software engineering workstation"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width Platform Overview Strip below Hero (computed strictly from live curriculum data) */}
          <div className="mt-14 pt-10 border-t border-white/20 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                {courses.length}
              </div>
              <div className="mt-1 text-sm text-white/80">
                Interactive courses across 6 branches
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                {totalTopicsCount}
              </div>
              <div className="mt-1 text-sm text-white/80">
                Guided lessons &amp; interactive code labs
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                {TRACKS.length}
              </div>
              <div className="mt-1 text-sm text-white/80">
                Career &amp; skill tracks
              </div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-white tabular-nums">
                7
              </div>
              <div className="mt-1 text-sm text-white/80">
                Languages in Universal Compiler
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Featured courses
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              High-impact curricula with live code execution and automated exercise checks.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
          >
            View all courses
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredCourses.map((course) => (
            <CourseCard key={course.slug} course={course} />
          ))}
        </div>
      </section>

      {/* 3. Browse by Engineering Branch */}
      <section className="bg-white dark:bg-[#080808] border-y border-neutral-200 dark:border-neutral-800 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171] mb-2">
                Core Engineering Branches
              </p>
              <h2 className="font-display text-3xl font-bold text-black dark:text-white">
                Browse by engineering branch
              </h2>
              <p className="mt-2 text-neutral-600 dark:text-neutral-400">
                Specific core skills mapped cleanly to CSE, CSE-AIML, CSE-DS, CSA, ECE / Core, and IT / Software.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline whitespace-nowrap shrink-0"
            >
              View all {courses.length} courses
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat) => {
              const branchCount = courses.filter(
                (c) => c.category.toLowerCase() === cat.name.toLowerCase()
              ).length;
              return (
                <Link
                  key={cat.slug}
                  to={`/categories/${cat.slug}`}
                  className="group p-6 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-[#0F0F0F] hover:border-[#B91C1C] dark:hover:border-[#DC2626] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded text-xs font-bold tracking-wide bg-[#B91C1C]/10 dark:bg-[#B91C1C]/20 text-[#991B1B] dark:text-[#F87171]">
                        {cat.name}
                      </span>
                      <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] transition-transform group-hover:translate-x-0.5" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-black dark:text-white group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] mb-2">
                      {cat.fullName}
                    </h3>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-4">
                      {cat.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-neutral-200/70 dark:border-neutral-800 text-xs font-semibold text-neutral-500 dark:text-neutral-400 tabular-nums">
                    {branchCount} core skill {branchCount === 1 ? 'course' : 'courses'}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Beginner / Intermediate / Advanced Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Courses for every experience level
            </h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Progress smoothly from writing your first Python variable to shipping production APIs.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg self-start">
            {(['Beginner', 'Intermediate', 'Advanced'] as Difficulty[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedLevel === lvl
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {levelCourses.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      </section>

      {/* 5. AI & Machine Learning Learning Section */}
      <section className="bg-black text-white border-y border-[#991B1B]/60 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-center mb-12">
            <div className="lg:col-span-7">
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#F87171] mb-3">
                AI & Machine Learning Curriculum
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white text-balance mb-4">
                Build real AI systems—paired with an adaptive AI Tutor.
              </h2>
              <p className="text-neutral-300 leading-relaxed max-w-2xl">
                Learn retrieval scoring, model evaluation, and schema-validated inference while asking tech.com’s built-in AI Tutor to explain code line by line, debug stack traces, or generate custom drills.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
              <Link
                to="/ai-tutor"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#DC2626] transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-4 h-4" />
                Open AI Tutor
              </Link>
              <Link
                to="/compiler"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-white/25 text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                Open Universal Compiler
              </Link>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {aiCourses.map((c) => (
              <Link
                key={c.slug}
                to={`/courses/${c.slug}`}
                className="p-6 rounded-xl bg-[#111111] border border-neutral-800 hover:border-[#DC2626] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#F87171] font-medium mb-2">
                    {c.technology} · {c.difficulty} · {c.durationHours}h
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mb-2">
                    {c.title}
                  </h3>
                  <p className="text-sm text-neutral-300 leading-relaxed mb-6">
                    {c.shortDescription}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#F87171]">
                  Start course <ArrowRight className="w-4 h-4 text-[#F87171]" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Career Tracks & Skill Tracks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-16">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Career tracks
              </h2>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Curated multi-course sequences aligned with real industry roles.
              </p>
            </div>
            <Link
              to="/tracks/career"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              Explore all {TRACKS.filter((t) => t.type === 'career').length} career tracks <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {careerTracks.map((track) => (
              <Link
                key={track.slug}
                to={`/tracks/${track.slug}`}
                className="group p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Career Track · {track.courseSlugs.length}{' '}
                    {track.courseSlugs.length === 1 ? 'course' : 'courses'} · {track.durationHours}h
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 mb-2">
                    {track.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
                    {track.description}
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {track.enrollmentCount.toLocaleString()} enrolled
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                    View Roadmap <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Focused skill tracks
              </h2>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                Sharpen a single capability in under two weekends.
              </p>
            </div>
            <Link
              to="/tracks/skills"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              All {TRACKS.filter((t) => t.type === 'skill').length} skill tracks <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {skillTracks.map((track) => (
              <Link
                key={track.slug}
                to={`/tracks/${track.slug}`}
                className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-1.5">
                  {track.technology} · {track.durationHours}h
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {track.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {track.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Why Learn With tech.com + Adjacent Student Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Engineered for retention, not passive video watching
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Every interaction on tech.com reinforces active recall—from executing SQL joins and compiling C++17 to daily practice sprints.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {[
            {
              icon: Code2,
              title: 'Instant Browser Execution',
              desc: 'Write Python, SQL, HTML5, CSS3, Java, and JavaScript in Monaco Editor with immediate console output and test feedback.',
            },
            {
              icon: Database,
              title: 'Live Relational Datasets',
              desc: 'Query real SQLite schemas and analytical records without installing local servers.',
            },
            {
              icon: Cpu,
              title: 'Adaptive AI Tutor',
              desc: 'Ask targeted questions, debug errors, or generate fresh practice exercises anytime.',
            },
            {
              icon: Terminal,
              title: 'Universal Multi-Language Compiler',
              desc: 'Compile and run Python, C++17, Java, SQL, JavaScript, HTML5, and CSS3 with built-in libraries ready.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
            >
              <item.icon className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-2">
                {item.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Open Access & Support */}
      <section className="bg-white dark:bg-slate-950 border-y border-slate-200 dark:border-slate-800 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-10 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0D0D0D] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                Open Learner Access
              </p>
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Every course, Universal Compiler &amp; AI Tutor included free
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Practice Python, C++17, Java, SQL, HTML5, CSS3, AI workflows, and branch-specific engineering skills in one place. For help, email nadesh.rajvardhan@gmail.com.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/compiler"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors"
              >
                Open Universal Compiler
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/support"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-neutral-300 dark:border-neutral-700 text-black dark:text-white hover:border-[#B91C1C] transition-colors"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ Accordion */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white text-center mb-10">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {PLATFORM_FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-medium text-slate-900 dark:text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Final Call to Action */}
        <div className="mt-16 p-8 sm:p-10 rounded-xl bg-gradient-to-br from-[#991B1B] to-[#5C0D14] border border-[#7F1D1D] text-center shadow-lg">
          <Terminal className="w-6 h-6 text-white mx-auto mb-3" />
          <h3 className="font-display text-2xl font-bold text-white mb-2">
            Ready to start coding hands-on?
          </h3>
          <p className="text-sm text-white/90 max-w-md mx-auto mb-6">
            Pick your learning goal, follow your Personal Assistant daily tasks, and run Python, C++, Java, SQL, HTML, or CSS in under 60 seconds.
          </p>
          <Link
            to={user ? '/courses' : '/signup'}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-black text-white hover:bg-[#1A1A1A] transition-colors"
          >
            {user ? 'Explore Courses' : 'Create Free Account'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
