import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { Play, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatFriendlyError } from '../lib/firebase';
import { executeCode, type ExecutionResult } from '../lib/sandbox';
import type { CodingLanguage } from '../types';

const STARTER_TEMPLATES: Record<CodingLanguage, string> = {
  python: `# tech.com Python Compiler — built-in libraries ready (numpy, pandas, scipy, scikit-learn, sympy, math, json)\nimport statistics\nimport math\n\nmetrics = [142, 168, 195, 220, 248]\ngrowth = ((metrics[-1] - metrics[0]) / metrics[0]) * 100\nprint(f"5-week growth: {growth:.1f}%")\nprint("Mean:", round(statistics.mean(metrics), 2), "| StdDev:", round(statistics.pstdev(metrics), 2))\n`,
  sql: `-- tech.com SQL Compiler — built-in starter tables ready: employees, customers, products, orders\nSELECT department, COUNT(*) AS headcount, ROUND(AVG(salary), 0) AS avg_salary\nFROM employees\nGROUP BY department\nORDER BY avg_salary DESC;\n`,
  javascript: `// tech.com JavaScript (ES2024) Compiler\nconst cohorts = [\n  { month: 'Jan', retained: 0.84 },\n  { month: 'Feb', retained: 0.88 },\n  { month: 'Mar', retained: 0.91 },\n];\nconst avg = cohorts.reduce((a, c) => a + c.retained, 0) / cohorts.length;\nconsole.log("Average retention:", (avg * 100).toFixed(1) + "%");\n`,
  java: `// tech.com Java Compiler — java.util.*, Collections, Arrays, Optional, java.time.* ready\nimport java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    int[] scores = {84, 88, 91, 95};\n    int sum = 0;\n    for (int s : scores) sum += s;\n    System.out.println("Average score: " + (double) sum / scores.length);\n  }\n}\n`,
  cpp: `// tech.com C++17 Compiler — STL & <bits/stdc++.h> ready\n#include <iostream>\n#include <vector>\n#include <numeric>\nusing namespace std;\n\nint main() {\n  vector<int> scores = {84, 88, 91, 95};\n  int sum = accumulate(scores.begin(), scores.end(), 0);\n  cout << "Average score: " << static_cast<double>(sum) / scores.size() << "\\n";\n  return 0;\n}\n`,
  html: `<!DOCTYPE html>\n<html lang="en">\n<body>\n  <main style="font-family: system-ui; padding: 16px;">\n    <h1>tech.com HTML5 Sandbox</h1>\n    <p>Edit this semantic HTML5 document and click <strong>Run Code</strong> to preview.</p>\n  </main>\n</body>\n</html>\n`,
  css: `/* tech.com CSS3 Compiler */\n.container {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n.card {\n  border: 2px solid #b91c1c;\n  border-radius: 10px;\n  font-weight: 600;\n}\n`,
};

const BUILTIN_LIB_NOTES: Record<CodingLanguage, string> = {
  python: 'Preloaded: numpy, pandas, scipy, scikit-learn, sympy, matplotlib, math, statistics, json, sqlite3',
  sql: 'Preloaded tables: employees, customers, products, orders (or CREATE TABLE your own)',
  javascript: 'Built-in: ES2024 runtime, JSON, Math, Intl, Array/Map/Set APIs',
  java: 'Built-in: java.util.* (ArrayList, HashMap, HashSet, TreeMap), Arrays, Collections, Optional, java.time.*',
  cpp: 'Built-in: GCC G++17 with STL & <bits/stdc++.h> (<vector>, <algorithm>, <map>, <numeric>)',
  html: 'Live HTML5 document sandbox preview',
  css: 'Live CSS3 layout & style preview',
};

export function WorkspacePage() {
  const [searchParams] = useSearchParams();
  const { theme, showToast } = useApp();

  const rawLang = searchParams.get('lang');
  const initialLang: CodingLanguage =
    rawLang === 'sql' ||
    rawLang === 'javascript' ||
    rawLang === 'python' ||
    rawLang === 'java' ||
    rawLang === 'cpp' ||
    rawLang === 'html' ||
    rawLang === 'css'
      ? rawLang
      : 'python';

  const [language, setLanguage] = useState<CodingLanguage>(initialLang);
  const [code, setCode] = useState<string>(
    searchParams.get('code') || STARTER_TEMPLATES[initialLang]
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);

  useEffect(() => {
    setLanguage(initialLang);
    setCode(searchParams.get('code') || STARTER_TEMPLATES[initialLang]);
    setResult(null);
  }, [initialLang, searchParams]);

  const handleLanguageSwitch = (nextLang: CodingLanguage) => {
    setLanguage(nextLang);
    if (code === STARTER_TEMPLATES[language] || !code.trim()) {
      setCode(STARTER_TEMPLATES[nextLang]);
    }
    setResult(null);
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await executeCode(language, code);
      setResult(res);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Unable to run code right now.'), 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Universal Compiler
        </h1>
      </div>

      {/* Compiler + Terminal */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-950 flex flex-col">
        {/* Minimal Toolbar: Selected Language + Built-in Library Note + Reset/Run */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select programming language"
              value={language}
              onChange={(e) => handleLanguageSwitch(e.target.value as CodingLanguage)}
              className="bg-slate-800 text-slate-100 text-xs font-mono px-3 py-1.5 rounded-md border border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
            >
              <option value="python">Python (Built-in Libraries)</option>
              <option value="sql">SQL (SQL.js)</option>
              <option value="javascript">JavaScript (ES2024)</option>
              <option value="java">Java (JDK Stdlib)</option>
              <option value="cpp">C++ (G++17 / STL)</option>
              <option value="html">HTML5 (Live Preview)</option>
              <option value="css">CSS3 (Live Preview)</option>
            </select>
            <span className="text-xs text-slate-400">
              {BUILTIN_LIB_NOTES[language]}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCode(STARTER_TEMPLATES[language]);
                setResult(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Running...' : 'Run Code'}
            </button>
          </div>
        </div>

        {/* Code Editor */}
        <div className="h-[400px] bg-white dark:bg-[#1e1e1e]">
          <Editor
            height="100%"
            language={language}
            theme={theme === 'dark' ? 'vs-dark' : 'vs'}
            value={code}
            onChange={(val) => setCode(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: '"JetBrains Mono", monospace',
              padding: { top: 14, bottom: 14 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>

        {/* Terminal / Output Console */}
        <div className="min-h-[200px] max-h-[280px] border-t border-slate-800 bg-[#050505] flex flex-col">
          <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300 font-semibold">Terminal</span>
            {result && (
              <span className="text-slate-500 tabular-nums">
                {result.runtimeLabel} · {result.durationMs}ms
              </span>
            )}
          </div>
          <div className="p-4 overflow-y-auto font-mono text-xs space-y-3">
            {!result ? (
              <p className="text-slate-500">
                Press Run Code to execute your {language.toUpperCase()} code with built-in libraries ready.
              </p>
            ) : (
              <>
                {result.stderr && (
                  <pre className="text-rose-400 whitespace-pre-wrap">
                    {result.stderr}
                  </pre>
                )}
                {result.sqlTables && result.sqlTables.length > 0 ? (
                  result.sqlTables.map((tbl, idx) => (
                    <div key={idx} className="overflow-x-auto border border-slate-800 rounded-lg">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-900 border-b border-slate-800">
                            {tbl.columns.map((c) => (
                              <th key={c} className="px-3 py-2 text-slate-300 font-semibold">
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
                ) : result.stdout ? (
                  <pre className="text-emerald-300 whitespace-pre-wrap">
                    {result.stdout}
                  </pre>
                ) : null}
                {result.html && (
                  <div className="rounded-lg border border-slate-800 overflow-hidden bg-white">
                    <iframe
                      title="Compiler live HTML/CSS preview"
                      sandbox="allow-scripts"
                      srcDoc={result.html}
                      className="w-full h-56 bg-white border-0"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
