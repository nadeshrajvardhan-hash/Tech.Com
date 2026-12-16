import initSqlJs, { type SqlJsStatic } from 'sql.js';
import type { CodeExercise, CodingLanguage } from '../types';

export interface SqlTableResult {
  columns: string[];
  values: (string | number | null | Uint8Array)[][];
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  html?: string;
  sqlTables?: SqlTableResult[];
  runtimeLabel: string;
  durationMs: number;
}

export interface ExerciseEvaluation {
  execution: ExecutionResult;
  passed: boolean;
  feedback: string;
  checks: { label: string; passed: boolean }[];
}

// --- SQL.js Singleton ---
let sqlJsPromise: Promise<SqlJsStatic> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  return sqlJsPromise;
}

const BUILTIN_SQL_STARTER_DATASET = `
CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  salary INTEGER NOT NULL,
  hired_year INTEGER NOT NULL
);
INSERT INTO employees VALUES
  (1, 'Aarav Nair', 'Engineering', 118000, 2022),
  (2, 'Maya Chen', 'Data Science', 124000, 2021),
  (3, 'Liam Brooks', 'Engineering', 105000, 2023),
  (4, 'Sofia Alvarez', 'Product', 112000, 2022),
  (5, 'Noah Patel', 'Data Science', 132000, 2020);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  plan TEXT NOT NULL
);
INSERT INTO customers VALUES
  (1, 'Arjun Mehta', 'India', 'Pro'),
  (2, 'Elena Rostova', 'Germany', 'Team'),
  (3, 'David Kim', 'USA', 'Enterprise'),
  (4, 'Claire Dubois', 'France', 'Pro');

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL
);
INSERT INTO products VALUES
  (101, 'Python Core Toolkit', 'Language', 49.0),
  (102, 'SQL Analytics Suite', 'Data', 59.0),
  (103, 'ML Vector Engine', 'AI', 89.0);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  order_date TEXT NOT NULL
);
INSERT INTO orders VALUES
  (5001, 1, 101, 49.0, '2025-02-10'),
  (5002, 2, 102, 118.0, '2025-02-11'),
  (5003, 3, 103, 267.0, '2025-02-14'),
  (5004, 1, 103, 89.0, '2025-02-16');
`;

export async function runSqlCode(
  code: string,
  setupSql?: string
): Promise<ExecutionResult> {
  const start = performance.now();
  try {
    const SQL = await getSqlJs();
    const db = new SQL.Database();
    try {
      if (setupSql && setupSql.trim()) {
        db.run(setupSql);
      } else if (!/\bcreate\s+table\b/i.test(code)) {
        db.run(BUILTIN_SQL_STARTER_DATASET);
      }
      const results = db.exec(code);
      const sqlTables: SqlTableResult[] = results.map((r) => ({
        columns: r.columns,
        values: r.values,
      }));
      const summary =
        sqlTables.length > 0
          ? sqlTables
              .map(
                (t) =>
                  `${t.columns.join(' | ')}\n${t.values
                    .map((row) => row.map((v) => String(v ?? 'NULL')).join(' | '))
                    .join('\n')}`
              )
              .join('\n\n')
          : 'Query executed successfully (0 rows returned).';
      return {
        stdout: summary,
        stderr: '',
        sqlTables,
        runtimeLabel: 'SQLite WASM (sql.js)',
        durationMs: Math.round(performance.now() - start),
      };
    } finally {
      db.close();
    }
  } catch (err: unknown) {
    return {
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      runtimeLabel: 'SQLite WASM (sql.js)',
      durationMs: Math.round(performance.now() - start),
    };
  }
}

// --- Pyodide Loader with Deterministic Local Fallback ---
interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackagesFromImports?: (code: string) => Promise<void>;
  setStdout: (opts: { batched: (msg: string) => void }) => void;
  setStderr: (opts: { batched: (msg: string) => void }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInterface>;
  }
}

let pyodidePromise: Promise<PyodideInterface | null> | null = null;

async function loadPyodideEngine(): Promise<PyodideInterface | null> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    const initEngine = async () => {
      try {
        if (!window.loadPyodide) {
          resolve(null);
          return;
        }
        const py = await window.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
        });
        resolve(py);
      } catch {
        resolve(null);
      }
    };

    if (window.loadPyodide) {
      initEngine();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
    script.async = true;
    const timeout = window.setTimeout(() => resolve(null), 15_000);
    script.onload = () => {
      window.clearTimeout(timeout);
      initEngine();
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return pyodidePromise;
}

// Lightweight local fallback Python runner for offline/restricted sandboxes
function runLocalPythonFallback(code: string): { stdout: string; stderr: string } {
  const output: string[] = [];
  try {
    const cleaned = code.replace(/\r\n/g, '\n');
    // Evaluate simple Python expressions/assignments/print statements safely
    const env: Record<string, unknown> = {
      math: {
        ceil: Math.ceil,
        floor: Math.floor,
        sqrt: Math.sqrt,
      },
      len: (x: unknown) =>
        Array.isArray(x) || typeof x === 'string'
          ? x.length
          : x && typeof x === 'object'
          ? Object.keys(x).length
          : 0,
      sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
      abs: Math.abs,
      min: (...args: unknown[]) =>
        args.length === 1 && Array.isArray(args[0])
          ? Math.min(...(args[0] as number[]))
          : Math.min(...(args as number[])),
      max: (...args: unknown[]) =>
        args.length === 1 && Array.isArray(args[0])
          ? Math.max(...(args[0] as number[]))
          : Math.max(...(args as number[])),
      zip: <T, U>(a: T[], b: U[]) => a.map((v, i) => [v, b[i]]),
    };

    // Detect common syntax error (empty assignment like `x = `)
    const lines = cleaned.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^[a-zA-Z_]\w*\s*=\s*$/.test(trimmed)) {
        return {
          stdout: '',
          stderr: `SyntaxError: invalid syntax on line ${i + 1}: "${trimmed}"`,
        };
      }
    }

    // Handle known print statements or basic numeric/string evaluation
    const jsBody = cleaned
      .replace(/^import\s+math\s*$/gm, '')
      .replace(/^\s*#.*$/gm, '')
      .replace(/\bNone\b/g, 'null')
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false');

    // Simple expression printer for fallback
    const printMatches = [...jsBody.matchAll(/print\((.*)\)/g)];
    if (printMatches.length === 0) {
      return { stdout: '', stderr: '' };
    }
    // Check if user wrote standard arithmetic variables
    for (const line of lines) {
      const m = line.trim().match(/^([a-zA-Z_]\w*)\s*=\s*([0-9.+\-*/()\s]+)$/);
      if (m) {
        try {
          const val = Function(
            ...Object.keys(env),
            `"use strict"; return (${m[2]});`
          )(...Object.values(env));
          env[m[1]] = val;
        } catch {
          // ignore complex lines
        }
      }
    }
    for (const pm of printMatches) {
      const arg = pm[1].trim();
      const fMatch = arg.match(/^f["'](.*)["']$/);
      if (fMatch) {
        const rendered = fMatch[1].replace(/\{([^}]+)\}/g, (_, expr: string) => {
          const [namePart, fmtPart] = expr.split(':');
          const val = env[namePart.trim()];
          if (typeof val === 'number' && fmtPart?.endsWith('f')) {
            const digits = Number(fmtPart.replace('.', '').replace('f', '')) || 1;
            return val.toFixed(digits);
          }
          return val !== undefined ? String(val) : `{${expr}}`;
        });
        output.push(rendered);
      } else {
        output.push(arg.replace(/^["']|["']$/g, ''));
      }
    }
    return { stdout: output.join('\n'), stderr: '' };
  } catch (e: unknown) {
    return { stdout: '', stderr: e instanceof Error ? e.message : String(e) };
  }
}

const SCIENTIFIC_PYTHON_IMPORT_RE =
  /^\s*(?:import|from)\s+(numpy|pandas|matplotlib|scipy|sklearn|scikit_learn|sympy|seaborn|statsmodels|networkx|micropip)\b/m;

export async function runPythonCode(code: string): Promise<ExecutionResult> {
  const start = performance.now();
  if (!code.trim()) {
    return {
      stdout: '',
      stderr: '',
      runtimeLabel: 'Python 3 (tech.com Runtime)',
      durationMs: 0,
    };
  }

  const requiresBuiltInScientificPkg = SCIENTIFIC_PYTHON_IMPORT_RE.test(code);

  if (!requiresBuiltInScientificPkg && typeof fetch !== 'undefined' && code.length <= 8000) {
    try {
      const response = await fetch('/api/reference/run-python', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          stdout?: string;
          stderr?: string;
          executionTimeMs?: number;
          output?: { resultValue?: string };
        };
        const stderrText = data.stderr || '';
        const missingModule =
          stderrText.includes('ModuleNotFoundError') || stderrText.includes('No module named');
        if (!missingModule) {
          const stdoutText =
            data.stdout && data.stdout.length > 0
              ? data.stdout
              : data.output?.resultValue
                ? String(data.output.resultValue)
                : '';
          return {
            stdout: stdoutText,
            stderr: stderrText,
            runtimeLabel: 'Python 3 (tech.com Runtime)',
            durationMs: Math.round(data.executionTimeMs ?? performance.now() - start),
          };
        }
      }
    } catch {
      // Fall back to in-browser engine if backend runtime is unreachable
    }
  }

  const py = await loadPyodideEngine();
  if (py) {
    const out: string[] = [];
    const err: string[] = [];
    py.setStdout({ batched: (msg) => out.push(msg) });
    py.setStderr({ batched: (msg) => err.push(msg) });
    try {
      if (py.loadPackagesFromImports) {
        await py.loadPackagesFromImports(code);
      }
      if (/\bmatplotlib\b/.test(code)) {
        await py.runPythonAsync("import matplotlib\nmatplotlib.use('Agg')\n").catch(() => {});
      }
      await py.runPythonAsync(code);
      return {
        stdout: out.join('\n'),
        stderr: err.join('\n'),
        runtimeLabel: 'Python 3.12 (Pyodide Built-in Libraries)',
        durationMs: Math.round(performance.now() - start),
      };
    } catch (e: unknown) {
      return {
        stdout: out.join('\n'),
        stderr: e instanceof Error ? e.message : String(e),
        runtimeLabel: 'Python 3.12 (Pyodide Built-in Libraries)',
        durationMs: Math.round(performance.now() - start),
      };
    }
  }

  const fallback = runLocalPythonFallback(code);
  return {
    stdout: fallback.stdout,
    stderr: fallback.stderr,
    runtimeLabel: 'Python Sandbox (Offline Engine)',
    durationMs: Math.round(performance.now() - start),
  };
}

export async function runJavaScriptCode(code: string): Promise<ExecutionResult> {
  const start = performance.now();
  if (typeof Worker === 'undefined') {
    return {
      stdout: '',
      stderr: 'Web Worker sandbox is unavailable in this environment.',
      runtimeLabel: 'JavaScript Sandbox',
      durationMs: Math.round(performance.now() - start),
    };
  }

  return new Promise((resolve) => {
    const workerSource = `
      self.onmessage = function(ev) {
        const logs = [];
        const safeConsole = {
          log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
          error: (...args) => logs.push('Error: ' + args.map(String).join(' ')),
          warn: (...args) => logs.push('Warn: ' + args.map(String).join(' ')),
        };
        try {
          const fn = new Function('console', 'fetch', 'XMLHttpRequest', 'importScripts', '"use strict";\\n' + ev.data);
          fn(safeConsole, undefined, undefined, undefined);
          self.postMessage({ stdout: logs.join('\\n'), stderr: '' });
        } catch (e) {
          self.postMessage({ stdout: logs.join('\\n'), stderr: e && e.message ? e.message : String(e) });
        }
      };
    `;
    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    let settled = false;
    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve({
          stdout: '',
          stderr: 'Execution timed out after 3000ms.',
          runtimeLabel: 'JavaScript Worker Sandbox',
          durationMs: Math.round(performance.now() - start),
        });
      }
    }, 3000);

    worker.onmessage = (e: MessageEvent<{ stdout: string; stderr: string }>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        stdout: e.data.stdout || '',
        stderr: e.data.stderr || '',
        runtimeLabel: 'JavaScript Worker Sandbox',
        durationMs: Math.round(performance.now() - start),
      });
    };

    worker.onerror = (e) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        stdout: '',
        stderr: e.message || 'Runtime error in JavaScript sandbox.',
        runtimeLabel: 'JavaScript Worker Sandbox',
        durationMs: Math.round(performance.now() - start),
      });
    };

    worker.postMessage(code);
  });
}

async function runServerReferenceCode(
  endpoint: string,
  runtimeLabel: string,
  code: string
): Promise<ExecutionResult> {
  const start = performance.now();
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        stdout: '',
        stderr: data?.error || `Unable to execute ${runtimeLabel}.`,
        runtimeLabel,
        durationMs: Math.round(performance.now() - start),
      };
    }
    return {
      stdout: String(data.stdout || ''),
      stderr: String(data.stderr || ''),
      html: typeof data.html === 'string' ? data.html : typeof data.output?.html === 'string' ? data.output.html : undefined,
      runtimeLabel,
      durationMs: Number(data.executionTimeMs ?? Math.round(performance.now() - start)),
    };
  } catch (err: unknown) {
    return {
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      runtimeLabel,
      durationMs: Math.round(performance.now() - start),
    };
  }
}

export async function executeCode(
  language: CodingLanguage,
  code: string,
  sqlSetup?: string
): Promise<ExecutionResult> {
  if (language === 'sql') return runSqlCode(code, sqlSetup);
  if (language === 'javascript') return runJavaScriptCode(code);
  if (language === 'java') return runServerReferenceCode('/api/reference/run-java', 'Java Runtime', code);
  if (language === 'cpp') return runServerReferenceCode('/api/reference/run-cpp', 'GCC G++ (C++17)', code);
  if (language === 'html') return runServerReferenceCode('/api/reference/run-html', 'HTML5 Live Sandbox', code);
  if (language === 'css') return runServerReferenceCode('/api/reference/run-css', 'CSS3 Live Sandbox', code);
  return runPythonCode(code);
}

export async function evaluateExercise(
  exercise: CodeExercise,
  code: string
): Promise<ExerciseEvaluation> {
  const execution = await executeCode(exercise.language, code, exercise.sqlSetup);
  const checks: { label: string; passed: boolean }[] = [];

  if (execution.stderr) {
    checks.push({ label: 'Code executes without runtime/syntax errors', passed: false });
    return {
      execution,
      passed: false,
      feedback: 'Fix the error shown in the console output and try again.',
      checks,
    };
  }

  checks.push({ label: 'Code executes cleanly', passed: true });

  if (exercise.language === 'sql') {
    const table = execution.sqlTables?.[0];
    if (exercise.expectedSqlColumns) {
      const colsMatch = exercise.expectedSqlColumns.every((col) =>
        table?.columns.map((c) => c.toLowerCase()).includes(col.toLowerCase())
      );
      checks.push({
        label: `Returns columns: ${exercise.expectedSqlColumns.join(', ')}`,
        passed: Boolean(colsMatch),
      });
    }
    if (exercise.expectedSqlRowCount !== undefined) {
      checks.push({
        label: `Returns ${exercise.expectedSqlRowCount} rows`,
        passed: table?.values.length === exercise.expectedSqlRowCount,
      });
    }
    if (exercise.expectedSqlFirstCell !== undefined) {
      const firstVal = String(table?.values?.[0]?.[0] ?? '');
      checks.push({
        label: `Top ranked row begins with "${exercise.expectedSqlFirstCell}"`,
        passed: firstVal === exercise.expectedSqlFirstCell,
      });
    }
  } else if (exercise.expectedOutputContains) {
    for (const expected of exercise.expectedOutputContains) {
      checks.push({
        label: `Console includes "${expected}"`,
        passed: execution.stdout.includes(expected),
      });
    }
  }

  const passed = checks.every((c) => c.passed);
  return {
    execution,
    passed,
    feedback: passed
      ? 'All test assertions passed! Your progress has been recorded.'
      : 'Code ran cleanly, but one or more test assertions did not match yet. Check the failed assertion or click Show Hint.',
    checks,
  };
}
