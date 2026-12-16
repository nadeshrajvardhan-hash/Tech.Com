import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Play,
  Save,
  Search,
  Send,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import { executeCode, type ExecutionResult } from '../lib/sandbox';
import type { Difficulty } from '../types';

export function ProjectsPage() {
  const { projects, submissions } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');

  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category))),
    [projects]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !p.technology.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (category && p.category !== category) return false;
      if (difficulty && p.difficulty !== difficulty) return false;
      return true;
    });
  }, [projects, search, category, difficulty]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
          Applied Practice Library
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Real-world projects
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-2xl">
          Solve authentic business and engineering problems using curated datasets, guided steps, and an integrated browser coding workspace.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by dataset, topic, or technology..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          />
        </div>
        <select
          aria-label="Filter projects by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter projects by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Difficulty | '')}
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((proj) => {
          const sub = submissions.find((s) => s.projectId === proj.slug);
          return (
            <div
              key={proj.slug}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors"
            >
              {proj.image && (
                <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={proj.image}
                    alt={proj.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      {proj.technology}
                    </span>{' '}
                    · {proj.difficulty} · {proj.durationMinutes} min
                  </span>
                  {sub?.status === 'submitted' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Submitted
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {proj.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1 mb-5">
                  {proj.description}
                </p>
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500 truncate max-w-[160px]">
                    {proj.datasetName}
                  </span>
                  <Link
                    to={`/projects/${proj.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {sub ? 'Open Workspace' : 'Start Project'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { projects, submissions, user, theme, saveProjectSubmission, showToast } = useApp();

  const project = projects.find((p) => p.slug === slug);
  const existingSub = submissions.find((s) => s.projectId === project?.slug);

  const [code, setCode] = useState(existingSub?.code || project?.starterCode || '');
  const [notes, setNotes] = useState(existingSub?.notes || '');
  const [checkedSteps, setCheckedSteps] = useState<string[]>(
    existingSub?.completedSteps || []
  );
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [output, setOutput] = useState<ExecutionResult | null>(null);

  useEffect(() => {
    setCode(existingSub?.code || project?.starterCode || '');
    setNotes(existingSub?.notes || '');
    setCheckedSteps(existingSub?.completedSteps || []);
    setOutput(null);
  }, [project?.slug, existingSub?.id]);

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Project not found</h1>
        <Link to="/projects" className="text-emerald-600 font-semibold">
          Back to Projects
        </Link>
      </div>
    );
  }

  const isSubmitted = existingSub?.status === 'submitted';

  const toggleStep = (stepId: string) => {
    setCheckedSteps((prev) =>
      prev.includes(stepId) ? prev.filter((s) => s !== stepId) : [...prev, stepId]
    );
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await executeCode(project.language, code, project.sqlSetup);
      setOutput(res);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to run code right now.'), 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSave = async (status: 'draft' | 'submitted') => {
    if (!user) {
      showToast('Sign in to save or submit your project.', 'info');
      navigate(`/login?redirect=/projects/${project.slug}`);
      return;
    }
    setSubmitting(true);
    try {
      await saveProjectSubmission(
        project.slug,
        project.language,
        code,
        checkedSteps,
        status,
        notes
      );
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to save your project submission.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
            {project.category} · {project.technology} · {project.difficulty} · {project.durationMinutes} min
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {project.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            {project.overview}
          </p>
        </div>
        {isSubmitted && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-sm font-semibold shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            Project Completed & Submitted
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Left Instructions & Dataset Schema */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Dataset: {project.datasetName}
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {project.datasetDescription}
            </p>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <th className="px-3 py-2 font-semibold">Column</th>
                    <th className="px-3 py-2 font-semibold">Type</th>
                    <th className="px-3 py-2 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {project.datasetColumns.map((col) => (
                    <tr key={col.name}>
                      <td className="px-3 py-2 font-mono text-emerald-700 dark:text-emerald-400">
                        {col.name}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-500">{col.type}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                        {col.desc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Step-by-step tasks
            </h2>
            <div className="space-y-3">
              {project.steps.map((step) => {
                const done = checkedSteps.includes(step.id);
                return (
                  <label
                    key={step.id}
                    className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      disabled={isSubmitted}
                      onChange={() => toggleStep(step.id)}
                      className="mt-1 accent-emerald-600"
                    />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {step.title}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        {step.instruction}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <label
              htmlFor="project-notes"
              className="block font-display text-sm font-bold text-slate-900 dark:text-white"
            >
              Findings & Summary Notes
            </label>
            <textarea
              id="project-notes"
              rows={3}
              disabled={isSubmitted}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize your key analytical takeaways before submitting..."
              className="w-full p-3 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Right Integrated Workspace */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-400">
              workspace.{project.language === 'sql' ? 'sql' : project.language === 'javascript' ? 'js' : 'py'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={running}
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-slate-800 border border-slate-700 text-white hover:bg-slate-700"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                {running ? 'Running...' : 'Run Code'}
              </button>
              {!isSubmitted && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSave('draft')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSave('submitted')}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Submit Project
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="h-[380px] bg-white dark:bg-[#1e1e1e]">
            <Editor
              height="100%"
              language={project.language}
              theme={theme === 'dark' ? 'vs-dark' : 'vs'}
              value={code}
              onChange={(val) => setCode(val ?? '')}
              options={{
                readOnly: isSubmitted,
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: '"JetBrains Mono", monospace',
                padding: { top: 14, bottom: 14 },
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>

          <div className="min-h-[200px] border-t border-slate-800 bg-[#050505] p-4 font-mono text-xs overflow-y-auto">
            <div className="text-slate-400 font-semibold mb-2">Execution Output</div>
            {!output ? (
              <p className="text-slate-500">
                Click Run Code to execute your analysis against the embedded dataset.
              </p>
            ) : output.stderr ? (
              <pre className="text-rose-400 whitespace-pre-wrap">{output.stderr}</pre>
            ) : output.sqlTables && output.sqlTables.length > 0 ? (
              output.sqlTables.map((tbl, idx) => (
                <div key={idx} className="overflow-x-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800">
                        {tbl.columns.map((c) => (
                          <th key={c} className="px-3 py-2 text-slate-300">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {tbl.values.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-1.5 text-emerald-300 tabular-nums">
                              {String(cell ?? 'NULL')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))
            ) : (
              <pre className="text-emerald-300 whitespace-pre-wrap">{output.stdout}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
