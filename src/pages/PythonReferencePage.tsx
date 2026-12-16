import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Play,
  RotateCcw,
  Search,
  Terminal,
  AlertTriangle,
} from 'lucide-react';
import {
  PYTHON_REF_CATEGORIES,
  PYTHON_REFERENCE_ENTRIES,
  type PythonRefCategory,
  type PythonRefEntry,
} from '../data/pythonReference';
import { apiRequest } from '../lib/api';

interface RunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
}

export function PythonReferencePage() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<PythonRefCategory | 'All'>('All');
  const [selectedId, setSelectedId] = useState<string>(PYTHON_REFERENCE_ENTRIES[0].id);
  const [editableCode, setEditableCode] = useState<string>(PYTHON_REFERENCE_ENTRIES[0].exampleCode);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PYTHON_REFERENCE_ENTRIES.filter((entry) => {
      if (activeCategory !== 'All' && entry.category !== activeCategory) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.syntax.toLowerCase().includes(q)
      );
    });
  }, [search, activeCategory]);

  const activeEntry: PythonRefEntry = useMemo(() => {
    const exact = filteredEntries.find((e) => e.id === selectedId);
    return exact || filteredEntries[0] || PYTHON_REFERENCE_ENTRIES[0];
  }, [filteredEntries, selectedId]);

  useEffect(() => {
    setEditableCode(activeEntry.exampleCode);
    setRunResult(null);
    setRunError(null);
  }, [activeEntry.id, activeEntry.exampleCode]);

  const handleSelectEntry = (entry: PythonRefEntry) => {
    setSelectedId(entry.id);
    setEditableCode(entry.exampleCode);
    setRunResult(null);
    setRunError(null);
  };

  const handleRunExample = async () => {
    setRunning(true);
    setRunError(null);
    try {
      const result = await apiRequest<RunResult>('/api/reference/run-python', {
        method: 'POST',
        body: { code: editableCode },
        timeoutMs: 20_000,
      });
      setRunResult(result);
    } catch (err: unknown) {
      setRunError(err instanceof Error ? err.message : 'Execution failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
            Interactive Documentation & Live Python 3.11 Sandbox
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Python Reference Center
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Search built-in functions, collection methods, keywords, exceptions, and standard modules across 16 categories—edit and run every example live or jump straight into the corresponding Python Masterclass lesson.
          </p>
        </div>

        <Link
          to="/courses/python-programming-masterclass"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          Open Python Masterclass (22 Chapters)
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Python functions, methods, modules, exceptions (e.g., enumerate, strip, sqlite3, ValueError)..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeCategory === 'All'
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            All Categories ({PYTHON_REFERENCE_ENTRIES.length})
          </button>
          {PYTHON_REF_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeCategory === cat
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Reference Explorer */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Matching Entries
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {filteredEntries.length} items
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
            {filteredEntries.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No reference entries match your query. Try clearing the search filter.
              </p>
            ) : (
              filteredEntries.map((entry) => {
                const isSelected = entry.id === activeEntry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectEntry(entry)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-l-2 border-emerald-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                      {entry.name}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {entry.category}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                      {entry.description}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Detail + Live Executable Example */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {activeEntry.category}
              </p>
              <h2 className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {activeEntry.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {activeEntry.description}
              </p>
            </div>
            <Link
              to={`/learn/${activeEntry.relatedTopic.courseId}/${activeEntry.relatedTopic.topicId}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Learn: {activeEntry.relatedTopic.label}
            </Link>
          </div>

          {/* Syntax */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Syntax
            </h3>
            <pre className="p-3.5 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto">
              <code>{activeEntry.syntax}</code>
            </pre>
          </div>

          {/* Parameters & Return Value */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Parameters
              </h3>
              {activeEntry.parameters.length === 0 ? (
                <p className="text-xs text-slate-500">No required parameters.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {activeEntry.parameters.map((p) => (
                    <li key={p.name}>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        {p.name}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400"> — {p.description}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Return Value
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeEntry.returnValue}
              </p>
            </div>
          </div>

          {activeEntry.environmentNote && (
            <div className="p-3.5 rounded-lg bg-crimson-50 dark:bg-crimson-950/40 border border-crimson-200 dark:border-crimson-800/60 flex items-start gap-2.5 text-xs text-black dark:text-white">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B91C1C] dark:text-[#F87171]" />
              <span>{activeEntry.environmentNote}</span>
            </div>
          )}

          {/* Live Executable Python Example */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Code2 className="w-4 h-4 text-emerald-600" />
                Live Python 3.11 Example (Editable)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditableCode(activeEntry.exampleCode);
                    setRunResult(null);
                    setRunError(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={handleRunExample}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  {running ? 'Running...' : 'Run Example'}
                </button>
              </div>
            </div>

            <textarea
              aria-label="Editable Python reference example"
              value={editableCode}
              onChange={(e) => setEditableCode(e.target.value)}
              rows={Math.max(5, editableCode.split('\n').length + 1)}
              spellCheck={false}
              className="w-full p-4 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed border border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />

            {runError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-mono">
                {runError}
              </div>
            )}

            {runResult && (
              <div className="rounded-lg bg-slate-950 border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    Python 3.11 Output
                  </span>
                  <span>
                    exit {runResult.exitCode} · {runResult.executionTimeMs}ms
                  </span>
                </div>
                <pre className="p-3.5 text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                  {runResult.stdout || '(no stdout output)'}
                </pre>
                {runResult.stderr && (
                  <pre className="px-3.5 pb-3.5 text-xs font-mono text-rose-400 whitespace-pre-wrap">
                    {runResult.stderr}
                  </pre>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
