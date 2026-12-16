import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  Copy,
  Search,
  Terminal,
} from 'lucide-react';
import { RESOURCES } from '../data/catalog';
import { SKILL_DOCS, SKILL_DOC_CATEGORIES, type SkillDocItem } from '../data/skillDocs';
import { useApp } from '../context/AppContext';

export function ResourcesPage() {
  const { profile, toggleBookmarkResource } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState<string>('All');
  const [formatFilter, setFormatFilter] = useState<string>('');
  const [onlySaved, setOnlySaved] = useState(false);

  const bookmarked = profile?.bookmarkedResources || [];
  const articleFormats = useMemo(
    () => Array.from(new Set(RESOURCES.map((r) => r.type))),
    []
  );

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKILL_DOCS.filter((doc) => {
      if (skillFilter !== 'All' && doc.skill !== skillFilter) return false;
      if (onlySaved && !bookmarked.includes(doc.slug)) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.skill.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.sections.some(
          (s) =>
            s.heading.toLowerCase().includes(q) ||
            s.summary.toLowerCase().includes(q)
        )
      );
    });
  }, [search, skillFilter, onlySaved, bookmarked]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RESOURCES.filter((r) => {
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.summary.toLowerCase().includes(q) &&
        !r.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (formatFilter && r.type !== formatFilter) return false;
      if (
        skillFilter !== 'All' &&
        !r.category.toLowerCase().includes(skillFilter.toLowerCase()) &&
        !r.title.toLowerCase().includes(skillFilter.toLowerCase())
      ) {
        return false;
      }
      if (onlySaved && !bookmarked.includes(r.slug)) return false;
      return true;
    });
  }, [search, skillFilter, formatFilter, onlySaved, bookmarked]);

  const launchCompiler = (doc: SkillDocItem) => {
    const snippet = doc.sections.find((s) => s.codeSnippet)?.codeSnippet || '';
    const lang = doc.compilerLanguage || 'python';
    const qs = new URLSearchParams({ lang });
    if (snippet) qs.set('code', snippet);
    navigate(`/compiler?${qs.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171] mb-2">
            Documentation &amp; Reference Hub
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Skill Docs, Reference Guides &amp; Cheat Sheets
          </h1>
          <p className="mt-2 text-neutral-600 dark:text-neutral-400 max-w-2xl">
            Structured documentation across every skill on tech.com — Python, SQL, C++17, Java, HTML5, CSS3, JavaScript, AI &amp; RAG, Data Science, DSA, and Cloud DevOps — with runnable examples.
          </p>
        </div>

        <Link
          to="/python-reference"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#991B1B] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          Open Python 16-Category Reference
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Search + Skill Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documentation across Python, SQL, C++, Java, HTML, CSS, AI, DSA..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] text-black dark:text-white focus:outline-none focus:border-[#B91C1C]"
            />
          </div>
          <select
            aria-label="Filter guide format"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] text-black dark:text-white"
          >
            <option value="">All Guide Formats</option>
            {articleFormats.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOnlySaved((s) => !s)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              onlySaved
                ? 'border-[#B91C1C] bg-crimson-50 dark:bg-crimson-950/40 text-[#991B1B] dark:text-[#F87171]'
                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={onlySaved ? 'currentColor' : 'none'} />
            Saved ({bookmarked.length})
          </button>
        </div>

        {/* Skill Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {['All', ...SKILL_DOC_CATEGORIES].map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => setSkillFilter(skill)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                skillFilter === skill
                  ? 'bg-[#B91C1C] text-white'
                  : 'bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#B91C1C]'
              }`}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Skill Documentation Cards */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
            Skill Documentation ({filteredDocs.length})
          </h2>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="p-8 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-center text-sm text-neutral-500">
            No skill documentation matched your current filters.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDocs.map((doc) => {
              const isSaved = bookmarked.includes(doc.slug);
              return (
                <div
                  key={doc.slug}
                  className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between hover:border-[#B91C1C] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        <span className="text-[#991B1B] dark:text-[#F87171] font-semibold">
                          {doc.skill}
                        </span>{' '}
                        · {doc.level} · {doc.readMinutes} min
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleBookmarkResource(doc.slug)}
                        aria-label="Toggle bookmark"
                        className="p-1 text-neutral-400 hover:text-[#B91C1C]"
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <Link
                      to={`/docs/${doc.slug}`}
                      className="font-display text-lg font-bold text-black dark:text-white hover:text-[#991B1B] dark:hover:text-[#F87171] block mb-2"
                    >
                      {doc.title}
                    </Link>

                    <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-4">
                      {doc.summary}
                    </p>

                    <ul className="text-xs text-neutral-500 dark:text-neutral-400 space-y-1 mb-5">
                      {doc.sections.map((sec) => (
                        <li key={sec.heading} className="truncate">
                          · {sec.heading}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                    {doc.compilerLanguage ? (
                      <button
                        type="button"
                        onClick={() => launchCompiler(doc)}
                        className="inline-flex items-center gap-1 font-semibold text-neutral-700 dark:text-neutral-300 hover:text-[#B91C1C] dark:hover:text-[#F87171]"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        Run in Compiler
                      </button>
                    ) : (
                      <span className="text-neutral-500">Reference Guide</span>
                    )}

                    <Link
                      to={`/docs/${doc.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                    >
                      Read Docs
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cheat Sheets & Deep-Dive Articles */}
      {filteredArticles.length > 0 && (
        <section className="space-y-5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
            Cheat Sheets &amp; Deep-Dive Guides ({filteredArticles.length})
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredArticles.map((res) => {
              const isSaved = bookmarked.includes(res.slug);
              return (
                <div
                  key={res.slug}
                  className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between hover:border-[#B91C1C] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        <span className="text-[#991B1B] dark:text-[#F87171] font-semibold">
                          {res.type}
                        </span>{' '}
                        · {res.category} · {res.readMinutes} min read
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleBookmarkResource(res.slug)}
                        aria-label="Toggle bookmark"
                        className="p-1 text-neutral-400 hover:text-[#B91C1C]"
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <Link
                      to={`/resources/${res.slug}`}
                      className="font-display text-lg font-bold text-black dark:text-white hover:text-[#991B1B] dark:hover:text-[#F87171] block mb-2"
                    >
                      {res.title}
                    </Link>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mb-5">
                      {res.summary}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                    <span className="text-neutral-500">{res.publishedDate}</span>
                    <Link
                      to={`/resources/${res.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                    >
                      Read {res.type}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export function ResourceDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { profile, courses, toggleBookmarkResource } = useApp();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const skillDoc = SKILL_DOCS.find((d) => d.slug === slug);
  const article = RESOURCES.find((r) => r.slug === slug);

  const copySnippet = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (skillDoc) {
    const isSaved = profile?.bookmarkedResources?.includes(skillDoc.slug) ?? false;
    const relatedCourse = courses.find((c) => c.slug === skillDoc.relatedCourseSlug);

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/docs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-black dark:hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Skill Documentation
          </Link>
          {skillDoc.referenceRoute && (
            <Link
              to={skillDoc.referenceRoute}
              className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
            >
              Open Full 16-Category Reference →
            </Link>
          )}
        </div>

        <header className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span className="text-[#991B1B] dark:text-[#F87171] font-semibold">
                {skillDoc.skill} Documentation
              </span>{' '}
              · {skillDoc.level} · {skillDoc.readMinutes} min read
            </p>
            <button
              type="button"
              onClick={() => toggleBookmarkResource(skillDoc.slug)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800"
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Bookmark'}
            </button>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white leading-tight">
            {skillDoc.title}
          </h1>
          <p className="text-base text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {skillDoc.summary}
          </p>
        </header>

        <div className="space-y-8">
          {skillDoc.sections.map((section, idx) => {
            const snippetId = `${skillDoc.id}-${idx}`;
            return (
              <section
                key={section.heading}
                className="p-6 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-black dark:text-white">
                  {idx + 1}. {section.heading}
                </h2>
                <p className="text-sm sm:text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  {section.summary}
                </p>
                <ul className="space-y-1.5 text-sm text-neutral-600 dark:text-neutral-400 list-disc pl-5">
                  {section.keyPoints.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>

                {section.codeSnippet && (
                  <div className="rounded-xl border border-neutral-800 overflow-hidden bg-neutral-950">
                    <div className="px-4 py-2 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between gap-2 text-xs font-mono text-neutral-300">
                      <span>{(section.codeLanguage || 'code').toUpperCase()} Example</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void copySnippet(snippetId, section.codeSnippet!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-700 hover:bg-neutral-800 text-neutral-200"
                        >
                          {copiedId === snippetId ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                        {section.codeLanguage && (
                          <button
                            type="button"
                            onClick={() => {
                              const qs = new URLSearchParams({
                                lang: section.codeLanguage!,
                                code: section.codeSnippet!,
                              });
                              navigate(`/compiler?${qs.toString()}`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#B91C1C] hover:bg-[#991B1B] text-white font-sans font-semibold"
                          >
                            <Terminal className="w-3 h-3" />
                            Run in Compiler
                          </button>
                        )}
                      </div>
                    </div>
                    <pre className="p-4 text-xs font-mono text-neutral-100 overflow-x-auto leading-relaxed">
                      <code>{section.codeSnippet}</code>
                    </pre>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {relatedCourse && (
          <div className="p-6 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] mb-1">
                Practice this skill interactively
              </p>
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                {relatedCourse.title}
              </h2>
            </div>
            <Link
              to={`/courses/${relatedCourse.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] whitespace-nowrap shrink-0"
            >
              Open Course
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </article>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Documentation not found</h1>
        <Link to="/docs" className="text-[#B91C1C] font-semibold">
          Back to Skill Docs &amp; Resources
        </Link>
      </div>
    );
  }

  const isSaved = profile?.bookmarkedResources?.includes(article.slug) ?? false;
  const relatedCourse = courses.find((c) => c.slug === article.relatedCourseSlug);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Link
        to="/resources"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-black dark:hover:text-white"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        All Docs &amp; Resources
      </Link>

      <header className="space-y-3 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span className="text-[#991B1B] dark:text-[#F87171] font-semibold">
              {article.type}
            </span>{' '}
            · {article.category} · {article.publishedDate} · {article.readMinutes} min read
          </p>
          <button
            type="button"
            onClick={() => toggleBookmarkResource(article.slug)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800"
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Bookmark'}
          </button>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white leading-tight">
          {article.title}
        </h1>
        <p className="text-base text-neutral-600 dark:text-neutral-300">{article.summary}</p>
      </header>

      <div className="space-y-4 text-base text-neutral-700 dark:text-neutral-300 leading-relaxed">
        {article.content.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {article.codeBlock && (
        <div className="rounded-xl border border-neutral-800 overflow-hidden bg-neutral-950">
          <div className="px-4 py-2 bg-neutral-900 text-xs font-mono text-neutral-400 flex items-center justify-between">
            <span>{article.codeBlock.language}</span>
            <button
              type="button"
              onClick={() => void copySnippet(article.id, article.codeBlock!.code)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-neutral-700 text-neutral-200 hover:bg-neutral-800"
            >
              {copiedId === article.id ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-neutral-100 overflow-x-auto leading-relaxed">
            <code>{article.codeBlock.code}</code>
          </pre>
        </div>
      )}

      {relatedCourse && (
        <div className="p-6 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171] mb-1">
              Practice this interactively
            </p>
            <h2 className="font-display text-lg font-bold text-black dark:text-white">
              {relatedCourse.title}
            </h2>
          </div>
          <Link
            to={`/courses/${relatedCourse.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] whitespace-nowrap shrink-0"
          >
            Open Course
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </article>
  );
}
