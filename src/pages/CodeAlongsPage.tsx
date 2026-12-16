import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Terminal } from 'lucide-react';
import { CODE_ALONGS } from '../data/catalog';
import { executeCode, type ExecutionResult } from '../lib/sandbox';

export function CodeAlongsPage() {
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState(CODE_ALONGS[0].id);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);

  const active = CODE_ALONGS.find((c) => c.id === activeId) || CODE_ALONGS[0];

  const handleQuickRun = async () => {
    setRunning(true);
    try {
      const res = await executeCode(active.starterLanguage, active.starterCode);
      setResult(res);
    } catch (err) {
      setResult({
        stdout: '',
        stderr: err instanceof Error ? err.message : 'Unable to run preview code right now.',
        durationMs: 0,
        runtimeLabel: 'Sandbox Error',
      });
    } finally {
      setRunning(false);
    }
  };

  const openInWorkspace = () => {
    const params = new URLSearchParams({
      lang: active.starterLanguage,
      code: active.starterCode,
    });
    navigate(`/compiler?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
          Guided Live Sessions
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Interactive Code-Alongs
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-2xl">
          Follow practitioner walkthroughs and launch any session’s starter notebook straight into your browser coding studio.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          {CODE_ALONGS.map((item) => {
            const selected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveId(item.id);
                  setResult(null);
                }}
                className={`w-full text-left p-5 rounded-xl border transition-colors ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                    {item.technology}
                  </span>{' '}
                  · {item.difficulty} · {item.durationMinutes} min
                </div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Hosted by {item.host}, {item.hostRole}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div>
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-2">
              {active.dateLabel} · {active.durationMinutes} minutes
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-2">
              {active.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {active.summary}
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Topics covered: {active.topics.join(' · ')}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 overflow-hidden bg-slate-950">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">
                starter.{active.starterLanguage === 'sql' ? 'sql' : active.starterLanguage === 'javascript' ? 'js' : 'py'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={running}
                  onClick={handleQuickRun}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  <Play className="w-3.5 h-3.5" />
                  {running ? 'Running...' : 'Run Preview'}
                </button>
                <button
                  type="button"
                  onClick={openInWorkspace}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Open Full IDE
                </button>
              </div>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
              <code>{active.starterCode}</code>
            </pre>
            {result && (
              <div className="p-4 border-t border-slate-800 bg-[#050505] font-mono text-xs">
                <div className="text-slate-400 mb-1">Console Output ({result.durationMs}ms)</div>
                <pre className={result.stderr ? 'text-rose-400' : 'text-emerald-300'}>
                  {result.stderr || result.stdout}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
