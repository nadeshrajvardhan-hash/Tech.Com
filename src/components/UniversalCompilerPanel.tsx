import { useState } from 'react';
import { Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Check,
  Copy,
  Maximize2,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { executeCode, type ExecutionResult } from '../lib/sandbox';
import type { CodingLanguage } from '../types';

export const UNIVERSAL_COMPILER_TEMPLATES: Record<CodingLanguage, string> = {
  python: `# tech.com Universal Compiler — Python 3
scores = [84, 88, 91, 95, 97]
avg = sum(scores) / len(scores)
print(f"Scores: {scores}")
print(f"Average: {avg:.2f}% | Highest: {max(scores)}%")
`,
  cpp: `// tech.com Universal Compiler — C++17 (g++)
#include <iostream>
#include <vector>
#include <numeric>
using namespace std;

int main() {
    vector<int> scores = {84, 88, 91, 95, 97};
    double avg = accumulate(scores.begin(), scores.end(), 0.0) / scores.size();
    cout << "C++17 Ready | Elements: " << scores.size() << "\\n";
    cout << "Average score: " << avg << "%\\n";
    return 0;
}
`,
  java: `// tech.com Universal Compiler — Java (OpenJDK)
public class Main {
    public static void main(String[] args) {
        int[] scores = {84, 88, 91, 95, 97};
        int sum = 0;
        for (int s : scores) sum += s;
        System.out.println("Java Ready | Average: " + String.format("%.2f", (double) sum / scores.length) + "%");
    }
}
`,
  sql: `-- tech.com Universal Compiler — SQL (SQLite)
CREATE TABLE courses (id INTEGER, branch TEXT, title TEXT, rating REAL);
INSERT INTO courses VALUES
  (1, 'CSE', 'Python Programming Masterclass', 4.9),
  (2, 'CSE', 'C++ Programming Masterclass', 4.9),
  (3, 'CSE', 'HTML5 & CSS3 Web Foundations', 4.8),
  (4, 'CSE-AIML', 'Machine Learning Foundations', 4.9);

SELECT branch, title, rating
FROM courses
ORDER BY rating DESC, id ASC;
`,
  javascript: `// tech.com Universal Compiler — JavaScript (ES2024)
const modules = [
  { name: "Syntax", completed: true },
  { name: "STL & Algorithms", completed: true },
  { name: "Web Components", completed: false },
];
const done = modules.filter((m) => m.completed).length;
console.log(\`Completed \${done}/\${modules.length} modules\`);
`,
  html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: system-ui, sans-serif; padding: 20px; background: #fafafa; color: #111; }
    .card { background: #fff; border: 1px solid #e5e5e5; border-left: 4px solid #b91c1c; border-radius: 10px; padding: 16px; }
    h1 { margin: 0 0 8px; font-size: 20px; color: #991b1b; }
    p { margin: 0; font-size: 14px; color: #404040; }
  </style>
</head>
<body>
  <article class="card">
    <h1>tech.com HTML5 Live Sandbox</h1>
    <p>Edit this HTML document and press <strong>Run Code</strong> to preview immediately.</p>
  </article>
</body>
</html>
`,
  css: `/* tech.com Universal Compiler — CSS3 Live Preview */
.container {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.card {
  border: 2px solid #b91c1c;
  border-radius: 10px;
  font-weight: 600;
}
`,
};

const COMPILER_LANGUAGES: {
  id: CodingLanguage;
  label: string;
  runtime: string;
  monacoId: string;
}[] = [
  { id: 'python', label: 'Python', runtime: 'Python 3', monacoId: 'python' },
  { id: 'cpp', label: 'C++17', runtime: 'g++ -std=c++17', monacoId: 'cpp' },
  { id: 'java', label: 'Java', runtime: 'OpenJDK', monacoId: 'java' },
  { id: 'sql', label: 'SQL', runtime: 'SQLite', monacoId: 'sql' },
  { id: 'javascript', label: 'JavaScript', runtime: 'ES2024', monacoId: 'javascript' },
  { id: 'html', label: 'HTML5', runtime: 'Live Preview', monacoId: 'html' },
  { id: 'css', label: 'CSS3', runtime: 'Live Preview', monacoId: 'css' },
];

interface UniversalCompilerPanelProps {
  initialLanguage?: CodingLanguage;
  height?: number;
}

export function UniversalCompilerPanel({
  initialLanguage = 'python',
  height = 320,
}: UniversalCompilerPanelProps) {
  const { theme } = useApp();
  const [language, setLanguage] = useState<CodingLanguage>(initialLanguage);
  const [codeByLang, setCodeByLang] = useState<Record<CodingLanguage, string>>(() => ({
    ...UNIVERSAL_COMPILER_TEMPLATES,
  }));
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);

  const activeMeta =
    COMPILER_LANGUAGES.find((l) => l.id === language) || COMPILER_LANGUAGES[0];
  const currentCode = codeByLang[language] ?? UNIVERSAL_COMPILER_TEMPLATES[language];

  const handleSelectLanguage = (nextLang: CodingLanguage) => {
    setLanguage(nextLang);
    setResult(null);
  };

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    try {
      const out = await executeCode(language, currentCode);
      setResult(out);
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: UNIVERSAL_COMPILER_TEMPLATES[language],
    }));
    setResult(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] overflow-hidden shadow-xs">
      {/* Header + Language Bar */}
      <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-[#111111] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-black dark:text-white leading-tight">
              Universal Multi-Language Compiler
            </h3>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              Practice Python, C++17, Java, SQL, JavaScript, HTML5 &amp; CSS3 live
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <Link
            to={`/workspace/new?lang=${language}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Full Studio
          </Link>
          <button
            type="button"
            disabled={running}
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {running ? 'Running...' : 'Run Code'}
          </button>
        </div>
      </div>

      {/* Language Selector Tabs */}
      <div className="px-4 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0D0D0D] flex items-center gap-1.5 overflow-x-auto">
        {COMPILER_LANGUAGES.map((lang) => {
          const isActive = lang.id === language;
          return (
            <button
              key={lang.id}
              type="button"
              onClick={() => handleSelectLanguage(lang.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white'
              }`}
            >
              <span>{lang.label}</span>
              <span
                className={`ml-1.5 text-[10px] font-mono ${
                  isActive ? 'text-white/80' : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {lang.runtime}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split Editor + Output */}
      <div className="grid lg:grid-cols-12">
        <div
          className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1e1e1e]"
          style={{ height }}
        >
          <Editor
            height="100%"
            language={activeMeta.monacoId}
            theme={theme === 'dark' ? 'vs-dark' : 'vs'}
            value={currentCode}
            onChange={(val) =>
              setCodeByLang((prev) => ({
                ...prev,
                [language]: val ?? '',
              }))
            }
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: '"JetBrains Mono", monospace',
              padding: { top: 12, bottom: 12 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>

        {/* Output / Preview Panel */}
        <div
          className="lg:col-span-5 bg-[#080808] text-white flex flex-col"
          style={{ height }}
        >
          <div className="px-4 py-2 border-b border-neutral-800 flex items-center justify-between text-xs font-mono shrink-0">
            <span className="text-neutral-300 font-semibold">Output Console</span>
            {result && (
              <span className="text-neutral-400 tabular-nums">
                {result.runtimeLabel} · {result.durationMs}ms
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-3">
            {!result ? (
              <p className="text-neutral-400 leading-relaxed">
                Select any language above, write or edit your code, and click{' '}
                <span className="text-white font-semibold">Run Code</span> to compile and inspect live output.
              </p>
            ) : (
              <>
                {result.stderr && (
                  <pre className="text-rose-400 whitespace-pre-wrap">{result.stderr}</pre>
                )}
                {result.sqlTables && result.sqlTables.length > 0 ? (
                  result.sqlTables.map((tbl, idx) => (
                    <div
                      key={idx}
                      className="overflow-x-auto border border-neutral-800 rounded-lg"
                    >
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-neutral-900 border-b border-neutral-800">
                            {tbl.columns.map((c) => (
                              <th key={c} className="px-3 py-1.5 text-neutral-300 font-semibold">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-800/70">
                          {tbl.values.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3 py-1.5 text-emerald-300 tabular-nums"
                                >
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
                  <pre className="text-emerald-300 whitespace-pre-wrap">{result.stdout}</pre>
                ) : null}

                {result.html && (
                  <div className="rounded-lg border border-neutral-800 overflow-hidden bg-white">
                    <iframe
                      title="Universal compiler live HTML/CSS preview"
                      sandbox="allow-scripts"
                      srcDoc={result.html}
                      className="w-full h-44 bg-white border-0"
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
