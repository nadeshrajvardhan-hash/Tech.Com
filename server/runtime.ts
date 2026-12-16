import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import readline from 'readline';
import vm from 'vm';
import { transformSync } from 'esbuild';
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import type {
  NotebookCellOutput,
  NotebookFileEntry,
  NotebookLanguage,
  RuntimeCapability,
} from './classroom-types.ts';

const EXECUTION_TIMEOUT_MS = 8000;
const PIP_TIMEOUT_MS = 25000;
const MAX_OUTPUT_BYTES = 128 * 1024;
const MAX_FILE_SIZE_BYTES = 512 * 1024;
const MAX_FILES_PER_SESSION = 25;
const KERNEL_IDLE_TTL_MS = 20 * 60 * 1000;

const ALLOWED_PYTHON_PACKAGES = new Set([
  'numpy',
  'pandas',
  'matplotlib',
  'seaborn',
  'scipy',
  'scikit-learn',
  'plotly',
  'sqlalchemy',
  'requests',
  'httpx',
  'fastapi',
  'pydantic',
  'sympy',
]);

const BASE_SANDBOX_ROOT = path.resolve(os.tmpdir(), 'kestrel-classroom-runtimes');

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function sanitizeSessionId(sessionId: string): string {
  const cleaned = sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!cleaned) throw new Error('Invalid notebook session ID.');
  return cleaned;
}

export function getSessionDirectory(sessionId: string): string {
  ensureDir(BASE_SANDBOX_ROOT);
  const safeId = sanitizeSessionId(sessionId);
  const dir = path.resolve(BASE_SANDBOX_ROOT, safeId);
  if (!dir.startsWith(BASE_SANDBOX_ROOT + path.sep)) {
    throw new Error('Invalid session workspace path.');
  }
  ensureDir(dir);
  ensureDir(path.join(dir, '.pylibs'));
  return dir;
}

function buildSafeChildEnv(sessionDir: string): NodeJS.ProcessEnv {
  const pyLibs = path.join(sessionDir, '.pylibs');
  return {
    PATH: process.env.PATH || '/usr/local/bin:/usr/bin:/bin',
    HOME: sessionDir,
    TMPDIR: sessionDir,
    LANG: 'C.UTF-8',
    PYTHONUNBUFFERED: '1',
    PYTHONDONTWRITEBYTECODE: '1',
    PYTHONPATH: pyLibs,
    NODE_NO_WARNINGS: '1',
  };
}

function truncateText(text: string): string {
  if (Buffer.byteLength(text, 'utf-8') <= MAX_OUTPUT_BYTES) return text;
  return `${text.slice(0, MAX_OUTPUT_BYTES)}\n... [output truncated at 128 KB limit]`;
}

// ============================================================================
// Runtime Availability Probing (Honest detection — never fakes missing tools)
// ============================================================================
let cachedCapabilities: RuntimeCapability[] | null = null;

function probeBinary(cmd: string, versionArgs: string[]): { ok: boolean; version: string | null } {
  try {
    const res = spawnSync(cmd, versionArgs, {
      encoding: 'utf-8',
      timeout: 2500,
    });
    if (res.error) return { ok: false, version: null };
    const combined = `${res.stdout || ''} ${res.stderr || ''}`.trim();
    const firstLine = combined.split('\n')[0]?.trim().slice(0, 80) || null;
    return { ok: res.status === 0 || Boolean(firstLine), version: firstLine };
  } catch {
    return { ok: false, version: null };
  }
}

export function getRuntimeCapabilities(): RuntimeCapability[] {
  if (cachedCapabilities) return cachedCapabilities;

  const py = probeBinary('python3', ['--version']);
  const node = probeBinary('node', ['--version']);
  const gcc = probeBinary('gcc', ['--version']);
  const gpp = probeBinary('g++', ['--version']);
  const java = probeBinary('javac', ['-version']);
  const go = probeBinary('go', ['version']);
  const r = probeBinary('Rscript', ['--version']);
  const rust = probeBinary('rustc', ['--version']);

  cachedCapabilities = [
    {
      language: 'python',
      label: 'Python 3',
      runtimeName: 'Persistent Python Kernel',
      available: py.ok,
      persistentSession: true,
      version: py.version,
    },
    {
      language: 'sql',
      label: 'SQL (SQLite)',
      runtimeName: 'Persistent SQLite Engine',
      available: true,
      persistentSession: true,
      version: 'SQLite 3 (sql.js)',
    },
    {
      language: 'javascript',
      label: 'JavaScript',
      runtimeName: 'Persistent Node.js Kernel',
      available: node.ok,
      persistentSession: true,
      version: node.version,
    },
    {
      language: 'typescript',
      label: 'TypeScript',
      runtimeName: 'esbuild + Persistent Node.js Kernel',
      available: node.ok,
      persistentSession: true,
      version: node.version ? `TypeScript / ${node.version}` : null,
    },
    {
      language: 'c',
      label: 'C (GCC)',
      runtimeName: 'Isolated GCC Compiler',
      available: gcc.ok,
      persistentSession: false,
      version: gcc.version,
    },
    {
      language: 'cpp',
      label: 'C++ (G++)',
      runtimeName: 'Isolated G++ Compiler',
      available: gpp.ok,
      persistentSession: false,
      version: gpp.version,
    },
    {
      language: 'java',
      label: 'Java (JVM)',
      runtimeName: java.ok ? 'OpenJDK JVM' : 'Built-in Java Sandbox',
      available: true,
      persistentSession: false,
      version: java.version || 'Java Sandbox (ES VM)',
      note: java.ok ? undefined : 'Running in built-in Java sandbox (OpenJDK binary not installed in container).',
    },
    {
      language: 'go',
      label: 'Go',
      runtimeName: 'Go Toolchain',
      available: go.ok,
      persistentSession: false,
      version: go.version,
      note: go.ok ? undefined : 'Go toolchain not installed in this container image.',
    },
    {
      language: 'r',
      label: 'R',
      runtimeName: 'Rscript Runtime',
      available: r.ok,
      persistentSession: false,
      version: r.version,
      note: r.ok ? undefined : 'R runtime not installed in this container image.',
    },
    {
      language: 'rust',
      label: 'Rust',
      runtimeName: 'Rustc Compiler',
      available: rust.ok,
      persistentSession: false,
      version: rust.version,
      note: rust.ok ? undefined : 'Rust compiler not installed in this container image.',
    },
    {
      language: 'html',
      label: 'HTML5',
      runtimeName: 'Live HTML5 DOM Preview Sandbox',
      available: true,
      persistentSession: true,
      version: 'HTML5 / DOM Sandbox',
    },
    {
      language: 'css',
      label: 'CSS3',
      runtimeName: 'Live CSS3 Style Engine Sandbox',
      available: true,
      persistentSession: true,
      version: 'CSS3 Cascade & Layout Sandbox',
    },
  ];
  return cachedCapabilities;
}

// ============================================================================
// Persistent Python Kernel Worker (True Cross-Cell State Persistence)
// ============================================================================
const PYTHON_KERNEL_SCRIPT = `
import ast, contextlib, io, json, sys, traceback, types

namespace = {"__name__": "__main__", "__builtins__": __builtins__}

def safe_vars(ns):
    out = {}
    for k, v in list(ns.items()):
        if k.startswith("_") or isinstance(v, types.ModuleType) or callable(v):
            continue
        try:
            rep = repr(v)
            if len(rep) > 80:
                rep = rep[:77] + "..."
            out[k] = f"{type(v).__name__}: {rep}"
        except Exception:
            out[k] = type(v).__name__
        if len(out) >= 24:
            break
    return out

for raw in sys.stdin:
    raw = raw.strip()
    if not raw:
        continue
    req = json.loads(raw)
    req_id = req.get("id", "")
    code = req.get("code", "")
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    result_val = None
    exit_code = 0
    try:
        tree = ast.parse(code, filename="<notebook>", mode="exec")
        last_expr = None
        if tree.body and isinstance(tree.body[-1], ast.Expr):
            last_expr = ast.Expression(body=tree.body.pop().value)
            ast.fix_missing_locations(last_expr)
        with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
            if tree.body:
                exec(compile(tree, "<notebook>", "exec"), namespace)
            if last_expr is not None:
                val = eval(compile(last_expr, "<notebook>", "eval"), namespace)
                if val is not None:
                    result_val = repr(val)
    except BaseException as exc:
        if isinstance(exc, SystemExit):
            exit_code = exc.code if isinstance(exc.code, int) else 1
        else:
            exit_code = 1
            stderr_buf.write(traceback.format_exc())
    payload = {
        "id": req_id,
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "resultValue": result_val,
        "exitCode": exit_code,
        "variables": safe_vars(namespace),
    }
    sys.stdout.write(json.dumps(payload) + "\\n")
    sys.stdout.flush()
`;

// ============================================================================
// Persistent Node.js / TypeScript Kernel Worker (Cross-Cell State via vm)
// ============================================================================
const NODE_KERNEL_SCRIPT = `
const readline = require('readline');
const util = require('util');
const vm = require('vm');

const sandbox = {
  console: {
    log: (...args) => { currentStdout.push(args.map((a) => typeof a === 'string' ? a : util.inspect(a, { depth: 3 })).join(' ')); },
    error: (...args) => { currentStderr.push(args.map((a) => typeof a === 'string' ? a : util.inspect(a, { depth: 3 })).join(' ')); },
    warn: (...args) => { currentStderr.push(args.map((a) => typeof a === 'string' ? a : util.inspect(a, { depth: 3 })).join(' ')); },
  },
  Math, Date, JSON, Array, Object, Number, String, Boolean, Map, Set, RegExp, Promise, Error, TypeError, RangeError,
  parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
};
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
let currentStdout = [];
let currentStderr = [];

function snapshotVars() {
  const skip = new Set(['console', 'Math', 'Date', 'JSON', 'Array', 'Object', 'Number', 'String', 'Boolean', 'Map', 'Set', 'RegExp', 'Promise', 'Error', 'TypeError', 'RangeError', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'globalThis']);
  const out = {};
  for (const key of Object.keys(sandbox)) {
    if (skip.has(key) || typeof sandbox[key] === 'function') continue;
    try {
      const s = util.inspect(sandbox[key], { depth: 1, breakLength: 80 });
      out[key] = (typeof sandbox[key]) + ': ' + (s.length > 80 ? s.slice(0, 77) + '...' : s);
    } catch {
      out[key] = typeof sandbox[key];
    }
    if (Object.keys(out).length >= 24) break;
  }
  return out;
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
  if (!line.trim()) return;
  const req = JSON.parse(line);
  currentStdout = [];
  currentStderr = [];
  let resultValue = null;
  let exitCode = 0;
  try {
    // Convert top-level const/let declarations so variables persist on sandbox across cells
    const rewritten = String(req.code || '')
      .replace(/^(\\s*)(?:const|let)\\s+([a-zA-Z_$][\\w$]*)\\s*=/gm, '$1var $2 =');
    const val = vm.runInContext(rewritten, ctx, { timeout: 6000, filename: 'notebook.js' });
    const resolved = val && typeof val.then === 'function' ? await val : val;
    if (resolved !== undefined) {
      resultValue = typeof resolved === 'string' ? resolved : util.inspect(resolved, { depth: 3 });
    }
  } catch (err) {
    exitCode = 1;
    currentStderr.push(err && err.stack ? String(err.stack) : String(err));
  }
  process.stdout.write(JSON.stringify({
    id: req.id,
    stdout: currentStdout.join('\\n'),
    stderr: currentStderr.join('\\n'),
    resultValue,
    exitCode,
    variables: snapshotVars(),
  }) + '\\n');
});
`;

interface PendingRequest {
  resolve: (val: {
    stdout: string;
    stderr: string;
    resultValue?: string;
    exitCode: number;
    variables?: Record<string, string>;
  }) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

class PersistentSubprocessKernel {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private pending = new Map<string, PendingRequest>();
  private lastUsedAt = Date.now();
  public executionCount = 0;

  constructor(
    private readonly sessionId: string,
    private readonly kind: 'python' | 'node'
  ) {}

  private start(): void {
    if (this.proc && !this.proc.killed) return;
    const sessionDir = getSessionDirectory(this.sessionId);
    const env = buildSafeChildEnv(sessionDir);

    const args =
      this.kind === 'python'
        ? ['-u', '-I', '-c', PYTHON_KERNEL_SCRIPT]
        : ['-e', NODE_KERNEL_SCRIPT];
    const bin = this.kind === 'python' ? 'python3' : 'node';

    // For python, avoid -I stripping PYTHONPATH by adding sessionDir/.pylibs explicitly in script
    const pyScriptWithLibs = `import sys; sys.path.insert(0, ${JSON.stringify(
      path.join(sessionDir, '.pylibs')
    )})\n${PYTHON_KERNEL_SCRIPT}`;
    const finalArgs = this.kind === 'python' ? ['-u', '-c', pyScriptWithLibs] : args;

    const child = spawn(bin, finalArgs, {
      cwd: sessionDir,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.proc = child;

    const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
    rl.on('line', (line) => {
      try {
        const msg = JSON.parse(line);
        const entry = this.pending.get(msg.id);
        if (entry) {
          clearTimeout(entry.timer);
          this.pending.delete(msg.id);
          entry.resolve({
            stdout: truncateText(String(msg.stdout || '')),
            stderr: truncateText(String(msg.stderr || '')),
            resultValue:
              msg.resultValue !== null && msg.resultValue !== undefined
                ? truncateText(String(msg.resultValue))
                : undefined,
            exitCode: Number(msg.exitCode ?? 0),
            variables: msg.variables || {},
          });
        }
      } catch {
        // ignore stray non-json lines
      }
    });

    child.on('error', (err) => {
      for (const [id, entry] of this.pending.entries()) {
        clearTimeout(entry.timer);
        this.pending.delete(id);
        entry.resolve({
          stdout: '',
          stderr: `Failed to start ${this.kind} runtime: ${err.message}`,
          exitCode: 1,
        });
      }
      this.proc = null;
    });

    child.on('exit', () => {
      for (const [id, entry] of this.pending.entries()) {
        clearTimeout(entry.timer);
        this.pending.delete(id);
        entry.resolve({
          stdout: '',
          stderr: 'Execution stopped or runtime kernel restarted.',
          exitCode: 130,
        });
      }
      this.proc = null;
    });
  }

  public isExpired(): boolean {
    return Date.now() - this.lastUsedAt > KERNEL_IDLE_TTL_MS;
  }

  public stop(): void {
    if (this.proc && !this.proc.killed) {
      try {
        this.proc.kill('SIGKILL');
      } catch {
        // ignore
      }
    }
    this.proc = null;
  }

  public restart(): void {
    this.stop();
    this.executionCount = 0;
  }

  public async execute(code: string, timeoutMs = EXECUTION_TIMEOUT_MS): Promise<NotebookCellOutput> {
    this.lastUsedAt = Date.now();
    this.start();
    if (!this.proc || !this.proc.stdin.writable) {
      throw new Error(`Unable to start ${this.kind} runtime kernel.`);
    }

    const startTime = Date.now();
    this.executionCount += 1;
    const count = this.executionCount;
    const reqId = crypto.randomBytes(6).toString('hex');

    const result = await new Promise<{
      stdout: string;
      stderr: string;
      resultValue?: string;
      exitCode: number;
      variables?: Record<string, string>;
    }>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(reqId);
        this.stop();
        resolve({
          stdout: '',
          stderr: `Execution timed out after ${Math.round(timeoutMs / 1000)}s (runtime auto-reset for safety).`,
          exitCode: 124,
        });
      }, timeoutMs);

      this.pending.set(reqId, { resolve, reject, timer });
      this.proc!.stdin.write(`${JSON.stringify({ id: reqId, code })}\n`);
    });

    return {
      ...result,
      executionTimeMs: Date.now() - startTime,
      timestamp: new Date().toISOString(),
      executionCount: count,
    };
  }
}

// ============================================================================
// Persistent Per-Session SQLite Engine (sql.js)
// ============================================================================
class PersistentSqlKernel {
  private db: SqlJsDatabase | null = null;
  private lastUsedAt = Date.now();
  public executionCount = 0;

  private async ensureDb(): Promise<SqlJsDatabase> {
    if (this.db) return this.db;
    const wasmPath = path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm');
    const SQL = await initSqlJs({
      locateFile: () => wasmPath,
    });
    const db = new SQL.Database();
    db.run(`
      CREATE TABLE departments (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        location TEXT NOT NULL
      );
      INSERT INTO departments VALUES
        (1, 'Engineering', 'San Francisco'),
        (2, 'Data Science', 'New York'),
        (3, 'Product', 'Austin'),
        (4, 'Operations', 'Seattle');

      CREATE TABLE Employees (
        id INTEGER PRIMARY KEY,
        EmployeeID INTEGER NOT NULL,
        name TEXT NOT NULL,
        LastName TEXT NOT NULL,
        FirstName TEXT NOT NULL,
        BirthDate TEXT NOT NULL,
        Notes TEXT,
        ManagerID INTEGER,
        department_id INTEGER,
        role TEXT NOT NULL,
        salary INTEGER NOT NULL,
        hire_year INTEGER NOT NULL
      );
      INSERT INTO Employees VALUES
        (1, 1, 'Nancy Davolio', 'Davolio', 'Nancy', '1968-12-08', 'Education includes a BA in psychology.', 2, 2, 'Senior Data Scientist', 148000, 2022),
        (2, 2, 'Andrew Fuller', 'Fuller', 'Andrew', '1952-02-19', 'Vice President of Sales.', NULL, 1, 'Platform Architect', 168000, 2020),
        (3, 3, 'Janet Leverling', 'Leverling', 'Janet', '1963-08-30', 'BS degree in chemistry.', 2, 2, 'ML Engineer', 155000, 2023),
        (4, 4, 'Margaret Peacock', 'Peacock', 'Margaret', '1958-09-19', 'BA in English literature.', 2, 3, 'Product Analyst', 118000, 2022),
        (5, 5, 'Steven Buchanan', 'Buchanan', 'Steven', '1955-03-04', 'Sales Manager, London.', 2, 1, 'Backend Engineer', 142000, 2021),
        (6, 6, 'Maya Lin', 'Lin', 'Maya', '1988-07-14', 'Analytics Lead.', 5, 4, 'Analytics Lead', 129000, 2023);

      CREATE TABLE Customers (
        customer_id INTEGER PRIMARY KEY,
        CustomerID INTEGER NOT NULL,
        name TEXT NOT NULL,
        CustomerName TEXT NOT NULL,
        ContactName TEXT,
        Address TEXT,
        City TEXT,
        PostalCode TEXT,
        country TEXT NOT NULL,
        tier TEXT NOT NULL
      );
      INSERT INTO Customers VALUES
        (1, 1, 'Alice Chen', 'Alfreds Futterkiste', 'Maria Anders', 'Obere Str. 57', 'Berlin', '12209', 'Germany', 'Enterprise'),
        (2, 2, 'Bob Patel', 'Ana Trujillo Emparedados', 'Ana Trujillo', 'Avda. de la Constitucion 2222', 'Mexico City', '05021', 'Mexico', 'Pro'),
        (3, 3, 'Charlie Diaz', 'Antonio Moreno Taqueria', 'Antonio Moreno', 'Mataderos 2312', 'Mexico City', '05023', 'Mexico', 'Enterprise'),
        (4, 4, 'Diya Sharma', 'Around the Horn', 'Thomas Hardy', '120 Hanover Sq.', 'London', 'WA1 1DP', 'UK', 'Starter'),
        (5, 5, 'Erik Lind', 'Berglunds snabbkop', 'Christina Berglund', 'Berguvsvagen 8', 'Lulea', 'S-958 22', 'Sweden', 'Pro'),
        (6, 6, 'Hanna Moos', 'Blauer See Delikatessen', 'Hanna Moos', 'Forsterstr. 57', 'Berlin', '68306', 'Germany', 'Starter'),
        (7, 7, 'Maria Silva', 'Comercio Mineiro', 'Pedro Afonso', NULL, 'Sao Paulo', '05432-043', 'Brazil', 'Pro');

      CREATE TABLE Categories (
        CategoryID INTEGER PRIMARY KEY,
        CategoryName TEXT NOT NULL,
        Description TEXT NOT NULL
      );
      INSERT INTO Categories VALUES
        (1, 'Beverages', 'Soft drinks, coffees, teas, beers, and ales'),
        (2, 'Condiments', 'Sweet and savory sauces, relishes, spreads, and seasonings'),
        (3, 'Confections', 'Desserts, candies, and sweet breads'),
        (4, 'Dairy Products', 'Cheeses and milk products');

      CREATE TABLE Suppliers (
        SupplierID INTEGER PRIMARY KEY,
        SupplierName TEXT NOT NULL,
        ContactName TEXT NOT NULL,
        City TEXT NOT NULL,
        Country TEXT NOT NULL
      );
      INSERT INTO Suppliers VALUES
        (1, 'Exotic Liquid', 'Charlotte Cooper', 'London', 'UK'),
        (2, 'New Orleans Cajun Delights', 'Shelley Burke', 'New Orleans', 'USA'),
        (3, 'Heli Susswaren GmbH', 'Petra Winkler', 'Berlin', 'Germany'),
        (4, 'Tokyo Traders', 'Yoshi Nagase', 'Tokyo', 'Japan');

      CREATE TABLE Shippers (
        ShipperID INTEGER PRIMARY KEY,
        ShipperName TEXT NOT NULL,
        Phone TEXT NOT NULL
      );
      INSERT INTO Shippers VALUES
        (1, 'Speedy Express', '(503) 555-9831'),
        (2, 'United Package', '(503) 555-3199'),
        (3, 'Federal Shipping', '(503) 555-9931');

      CREATE TABLE Products (
        ProductID INTEGER PRIMARY KEY,
        ProductName TEXT NOT NULL,
        SupplierID INTEGER NOT NULL,
        CategoryID INTEGER NOT NULL,
        Unit TEXT,
        Price REAL NOT NULL
      );
      INSERT INTO Products VALUES
        (1, 'Chais', 1, 1, '10 boxes x 20 bags', 18.00),
        (2, 'Chang', 1, 1, '24 - 12 oz bottles', 19.00),
        (3, 'Aniseed Syrup', 1, 2, '12 - 550 ml bottles', 10.00),
        (4, 'Chef Anton Cajun Seasoning', 2, 2, '48 - 6 oz jars', 22.00),
        (5, 'Carnarvon Tigers', 2, 3, '16 kg pkg.', 62.50),
        (6, 'Mozzarella di Giovanni', 3, 4, '24 - 200 g pkgs.', 34.80),
        (7, 'Gorgonzola Telino', 3, 4, '12 - 100 g pkgs', 12.50);

      CREATE TABLE Orders (
        order_id INTEGER PRIMARY KEY,
        OrderID INTEGER NOT NULL,
        customer_id INTEGER,
        CustomerID INTEGER,
        EmployeeID INTEGER,
        product TEXT NOT NULL,
        amount REAL NOT NULL,
        order_date TEXT NOT NULL,
        OrderDate TEXT NOT NULL,
        ShipperID INTEGER
      );
      INSERT INTO Orders VALUES
        (201, 10248, 1, 1, 1, 'Analytics Suite', 1200.00, '1996-07-04', '1996-07-04', 1),
        (202, 10249, 3, 3, 2, 'ML Compute Pack', 850.50, '1996-07-05', '1996-07-05', 2),
        (203, 10250, 1, 1, 1, 'SQL Connector', 420.00, '1996-07-08', '1996-07-08', 2),
        (204, 10251, 5, 5, 3, 'Legacy License', 300.00, '1996-07-12', '1996-07-12', 3),
        (205, 10252, 2, 2, 4, 'Data Pipeline', 640.00, '1996-07-18', '1996-07-18', 1);

      CREATE TABLE OrderDetails (
        OrderDetailID INTEGER PRIMARY KEY,
        OrderID INTEGER NOT NULL,
        ProductID INTEGER NOT NULL,
        Quantity INTEGER NOT NULL
      );
      INSERT INTO OrderDetails VALUES
        (1, 10248, 1, 12),
        (2, 10248, 4, 10),
        (3, 10249, 2, 35),
        (4, 10250, 5, 30),
        (5, 10251, 3, 15),
        (6, 10252, 6, 40);
    `);
    this.db = db;
    return db;
  }

  public isExpired(): boolean {
    return Date.now() - this.lastUsedAt > KERNEL_IDLE_TTL_MS;
  }

  public restart(): void {
    if (this.db) {
      try {
        this.db.close();
      } catch {
        // ignore
      }
      this.db = null;
    }
    this.executionCount = 0;
  }

  public async execute(sql: string): Promise<NotebookCellOutput> {
    this.lastUsedAt = Date.now();
    const startTime = Date.now();
    this.executionCount += 1;
    const count = this.executionCount;
    try {
      const db = await this.ensureDb();
      const results = db.exec(sql);
      if (results.length === 0) {
        return {
          stdout: 'Query executed successfully (0 result sets returned).',
          stderr: '',
          executionTimeMs: Date.now() - startTime,
          exitCode: 0,
          timestamp: new Date().toISOString(),
          executionCount: count,
        };
      }
      const last = results[results.length - 1];
      const columns = last.columns;
      const rows = last.values.slice(0, 200).map((r) =>
        r.map((cell) => (cell === null || cell === undefined ? null : typeof cell === 'number' ? cell : String(cell)))
      );
      const header = columns.join(' | ');
      const divider = columns.map((c) => '-'.repeat(Math.max(3, c.length))).join('-+-');
      const bodyLines = rows.map((r) => r.map((v) => (v === null ? 'NULL' : String(v))).join(' | '));
      const stdout = [header, divider, ...bodyLines].join('\n');
      return {
        stdout: truncateText(stdout),
        stderr: '',
        table: { columns, rows },
        executionTimeMs: Date.now() - startTime,
        exitCode: 0,
        timestamp: new Date().toISOString(),
        executionCount: count,
      };
    } catch (err) {
      return {
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        executionTimeMs: Date.now() - startTime,
        exitCode: 1,
        timestamp: new Date().toISOString(),
        executionCount: count,
      };
    }
  }
}

// ============================================================================
// Controlled Python Package Installer (!pip install <pkg>)
// ============================================================================
async function handleControlledPipInstall(
  sessionId: string,
  pipLines: string[]
): Promise<{ ok: boolean; stdout: string; stderr: string; exitCode: number }> {
  const sessionDir = getSessionDirectory(sessionId);
  const targetDir = path.join(sessionDir, '.pylibs');
  const requestedPackages: string[] = [];

  for (const rawLine of pipLines) {
    const cleaned = rawLine.replace(/^!?\s*pip3?\s+install\s+/i, '').trim();
    const parts = cleaned.split(/\s+/).filter((p) => p && !p.startsWith('-'));
    for (const part of parts) {
      // Strip optional version specifier e.g. numpy==1.26.0 -> numpy
      const baseName = part.split(/[=<>!~]/)[0].toLowerCase().trim();
      if (!/^[a-z0-9_-]+$/.test(baseName)) {
        return {
          ok: false,
          stdout: '',
          stderr: `Invalid package name "${part}".`,
          exitCode: 1,
        };
      }
      if (!ALLOWED_PYTHON_PACKAGES.has(baseName)) {
        return {
          ok: false,
          stdout: '',
          stderr: `Package "${baseName}" is not in the approved educational allowlist (${Array.from(
            ALLOWED_PYTHON_PACKAGES
          ).join(', ')}).`,
          exitCode: 1,
        };
      }
      requestedPackages.push(baseName);
    }
  }

  if (requestedPackages.length === 0) {
    return {
      ok: false,
      stdout: '',
      stderr: 'Specify at least one allowed Python package, e.g. !pip install numpy',
      exitCode: 1,
    };
  }

  return new Promise((resolve) => {
    const child = spawn(
      'python3',
      ['-m', 'pip', 'install', '--no-input', '--target', targetDir, ...requestedPackages],
      {
        cwd: sessionDir,
        env: buildSafeChildEnv(sessionDir),
      }
    );
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      stderr += `\nPackage installation timed out after ${PIP_TIMEOUT_MS / 1000}s.`;
    }, PIP_TIMEOUT_MS);

    child.stdout.on('data', (chunk) => {
      stdout = truncateText(stdout + chunk.toString('utf-8'));
    });
    child.stderr.on('data', (chunk) => {
      stderr = truncateText(stderr + chunk.toString('utf-8'));
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        ok: false,
        stdout,
        stderr: `Unable to invoke pip: ${err.message}`,
        exitCode: 1,
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const exitCode = code ?? 1;
      resolve({
        ok: exitCode === 0,
        stdout,
        stderr:
          exitCode === 0
            ? stderr
            : stderr ||
              'pip is not available or package registry is unreachable in this runtime environment.',
        exitCode,
      });
    });
  });
}

// ============================================================================
// One-Shot Compiled Language Runner (C / C++ / Go / Java / Rust / R)
// ============================================================================
function runSubprocessCapture(
  bin: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  timeoutMs = EXECUTION_TIMEOUT_MS
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((resolve) => {
    const child = spawn(bin, args, { cwd, env });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.stdout.on('data', (d) => {
      stdout = truncateText(stdout + d.toString('utf-8'));
    });
    child.stderr.on('data', (d) => {
      stderr = truncateText(stderr + d.toString('utf-8'));
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: err.message, exitCode: 1 });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: timedOut
          ? `${stderr}\nExecution timed out after ${Math.round(timeoutMs / 1000)}s.`
          : stderr,
        exitCode: timedOut ? 124 : code ?? 1,
      });
    });
  });
}

function formatPrintf(fmt: string, args: unknown[]): string {
  let idx = 0;
  return String(fmt)
    .replace(/%n/g, '\n')
    .replace(/%(?:\.(\d+))?([dfs])/g, (_match, dec, spec) => {
      const val = args[idx++];
      if (spec === 'd') return String(Math.trunc(Number(val ?? 0)));
      if (spec === 'f') {
        const digits = dec !== undefined ? Number(dec) : 6;
        return Number(val ?? 0).toFixed(digits);
      }
      return String(val ?? '');
    });
}

function extractBraceBlock(source: string, openBraceIdx: number): { body: string; endIdx: number } | null {
  let depth = 0;
  let inStr: '"' | "'" | null = null;
  for (let i = openBraceIdx; i < source.length; i++) {
    const ch = source[i];
    const prev = i > 0 ? source[i - 1] : '';
    if (inStr) {
      if (ch === inStr && prev !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { body: source.slice(openBraceIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

function stripJavaLineComments(source: string): string {
  let out = '';
  let inStr: '"' | "'" | null = null;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];
    const prev = i > 0 ? source[i - 1] : '';
    if (inStr) {
      out += ch;
      if (ch === inStr && prev !== '\\') inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++;
      if (i < source.length) out += '\n';
      continue;
    }
    out += ch;
  }
  return out;
}

function prefixFieldAccess(body: string, fieldNames: string[], paramNames: string[]): string {
  const activeFields = fieldNames.filter((f) => !paramNames.includes(f));
  if (activeFields.length === 0) return body;
  let result = body;
  for (const field of activeFields) {
    const re = new RegExp(`(?<!\\.)\\b${field}\\b`, 'g');
    result = result.replace(re, `this.${field}`);
  }
  return result;
}

function transpileJavaClassBlock(classDecl: string): string {
  // Convert a simple Java class definition (fields, constructor, methods) to JS class
  const headerMatch = /^(?:public\s+|abstract\s+|final\s+)*class\s+(\w+)(?:<[^>]+>)?(?:\s+extends\s+(\w+)(?:<[^>]+>)?)?(?:\s+implements\s+[^{]+)?\s*\{/.exec(
    classDecl.trim()
  );
  if (!headerMatch) return '';
  const className = headerMatch[1];
  const superClass = headerMatch[2];
  const openIdx = classDecl.indexOf('{');
  const block = extractBraceBlock(classDecl, openIdx);
  if (!block) return '';
  let body = block.body;

  // Strip annotations and modifiers inside class body
  body = body
    .replace(/@\w+(?:\([^)]*\))?/g, '')
    .replace(/\b(?:public|private|protected|final|abstract|synchronized|volatile|transient)\s+/g, '');

  // Extract constructors: ClassName(Type a, Type b) { ... }
  const ctorRe = new RegExp(`\\b${className}\\s*\\(([^)]*)\\)\\s*\\{`, 'g');
  const ctors: { params: string[]; body: string }[] = [];
  let strippedBody = '';
  let lastIdx = 0;
  let cm: RegExpExecArray | null;
  while ((cm = ctorRe.exec(body)) !== null) {
    strippedBody += body.slice(lastIdx, cm.index);
    const cOpen = cm.index + cm[0].length - 1;
    const cBlock = extractBraceBlock(body, cOpen);
    if (cBlock) {
      const params = cm[1]
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => p.split(/\s+/).pop() || 'arg');
      ctors.push({ params, body: cBlock.body });
      lastIdx = cBlock.endIdx + 1;
      ctorRe.lastIndex = lastIdx;
    } else {
      lastIdx = cm.index + cm[0].length;
    }
  }
  strippedBody += body.slice(lastIdx);

  // Convert methods: [static] ReturnType methodName(Type p1, Type p2) { ... }
  const rawMethods: { isStatic: boolean; name: string; params: string[]; body: string }[] = [];
  const rest = strippedBody;
  const methodRe = /(static\s+)?(?:<[^>]+>\s+)?[\w[\]<>]+\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
  let mm: RegExpExecArray | null;
  let mLast = 0;
  let fieldPart = '';
  while ((mm = methodRe.exec(rest)) !== null) {
    const methodName = mm[2];
    if (methodName === 'if' || methodName === 'for' || methodName === 'while' || methodName === 'switch' || methodName === 'catch') {
      continue;
    }
    fieldPart += rest.slice(mLast, mm.index);
    const mOpen = mm.index + mm[0].length - 1;
    const mBlock = extractBraceBlock(rest, mOpen);
    if (mBlock) {
      if (methodName !== 'main') {
        const isStatic = Boolean(mm[1]);
        const params = mm[3]
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => {
            const isVarargs = p.includes('...');
            const name = p.split(/\s+/).pop() || 'arg';
            return isVarargs ? `...${name}` : name;
          });
        rawMethods.push({ isStatic, name: methodName, params, body: mBlock.body });
      }
      mLast = mBlock.endIdx + 1;
      methodRe.lastIndex = mLast;
    } else {
      mLast = mm.index + mm[0].length;
    }
  }
  fieldPart += rest.slice(mLast);

  // Extract field declarations: [static] Type name [= val];
  const fieldLines: string[] = [];
  const fieldNames: string[] = [];
  const staticFields: string[] = [];
  for (const rawStmt of fieldPart.split(';')) {
    const stmt = rawStmt.trim();
    if (!stmt) continue;
    const fm = /^(static\s+)?[\w[\]<>]+\s+(.+)$/.exec(stmt);
    if (fm) {
      const isStatic = Boolean(fm[1]);
      for (const decl of fm[2].split(',')) {
        const d = decl.trim();
        if (!d) continue;
        const nameMatch = /^(\w+)/.exec(d);
        if (isStatic) {
          staticFields.push(`static ${d};`);
        } else {
          if (nameMatch) fieldNames.push(nameMatch[1]);
          if (d.includes('=')) {
            fieldLines.push(`this.${d};`);
          } else {
            fieldLines.push(`this.${d} = undefined;`);
          }
        }
      }
    }
  }

  const outMembers = rawMethods.map((m) => {
    const cleanParamNames = m.params.map((p) => p.replace(/^\.\.\./, ''));
    const bodyWithThis = m.isStatic ? m.body : prefixFieldAccess(m.body, fieldNames, cleanParamNames);
    return `${m.isStatic ? 'static ' : ''}${m.name}(${m.params.join(', ')}) { ${bodyWithThis} }`;
  });

  // Build constructor (supports simple overloading by arg count)
  let ctorCode = '';
  if (ctors.length === 1) {
    const c = ctors[0];
    const hasSuper = /\bsuper\s*\(/.test(c.body);
    const bodyWithThis = prefixFieldAccess(c.body, fieldNames, c.params);
    if (superClass && hasSuper) {
      const injected = bodyWithThis.replace(/super\s*\([^)]*\)\s*;/, (m) => `${m} ${fieldLines.join(' ')}`);
      ctorCode = `constructor(${c.params.join(', ')}) { ${injected} }`;
    } else {
      const superPrefix = superClass ? 'super(); ' : '';
      ctorCode = `constructor(${c.params.join(', ')}) { ${superPrefix}${fieldLines.join(' ')} ${bodyWithThis} }`;
    }
  } else if (ctors.length > 1) {
    const branches = ctors
      .map((c) => {
        const binds = c.params.map((p, idx) => `let ${p} = __args[${idx}];`).join(' ');
        const cleanBody = prefixFieldAccess(
          c.body.replace(/\bthis\s*\(([^)]*)\)\s*;/g, ''),
          fieldNames,
          c.params
        );
        return `if (__args.length === ${c.params.length}) { ${binds} ${cleanBody} }`;
      })
      .join(' else ');
    const superPrefix = superClass ? 'super(); ' : '';
    ctorCode = `constructor(...__args) { ${superPrefix}${fieldLines.join(' ')} ${branches} }`;
  } else if (fieldLines.length > 0 || superClass) {
    const superPrefix = superClass ? 'super(); ' : '';
    ctorCode = `constructor() { ${superPrefix}${fieldLines.join(' ')} }`;
  }

  return `class ${className}${superClass ? ` extends ${superClass}` : ''} {\n  ${staticFields.join('\n  ')}\n  ${ctorCode}\n  ${outMembers.join('\n  ')}\n}\n`;
}

function transpileSimpleJavaToJs(rawCode: string): string {
  // Strip package/import lines, block comments, line comments, and annotations
  let src = rawCode
    .replace(/^\s*(?:package|import)\s+[^;]+;/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  src = stripJavaLineComments(src).replace(/@\w+(?:\([^)]*\))?/g, '');

  // Convert Java text blocks """ ... """ to JS template strings
  src = src.replace(/"""([\s\S]*?)"""/g, (_m, inner) => '`' + inner.replace(/`/g, '\\`') + '`');

  // Convert simple enum declarations: enum Level { LOW, MEDIUM, HIGH }
  src = src.replace(/\benum\s+(\w+)\s*\{([^}]+)\}/g, (_m, name, items) => {
    const vals = items
      .split(',')
      .map((s: string) => s.trim().replace(/;.*$/, '').trim())
      .filter((s: string) => /^[A-Z0-9_]+$/i.test(s));
    if (vals.length === 0) return '';
    const entries = vals.map((v: string) => `${v}: "${v}"`).join(', ');
    return `const ${name} = Object.assign({ ${entries} }, { values: () => [${vals.map((v: string) => `"${v}"`).join(', ')}], valueOf: (k) => k });`;
  });

  // Extract helper classes (classes that do NOT contain public static void main)
  let helperClassesJs = '';
  const mainMatch = /public\s+static\s+void\s+main\s*\([^)]*\)(?:\s+throws\s+[^{]+)?\s*\{/.exec(src);
  let staticHelpers = '';
  let body = src;

  if (mainMatch && mainMatch.index !== undefined) {
    const openIdx = mainMatch.index + mainMatch[0].length - 1;
    const block = extractBraceBlock(src, openIdx);
    if (block) {
      body = block.body;

      // Scan top-level classes in src
      const classRe = /(?:public\s+|abstract\s+|final\s+)*class\s+(\w+)(?:<[^>]+>)?(?:\s+extends\s+\w+(?:<[^>]+>)?)?(?:\s+implements\s+[^{]+)?\s*\{/g;
      let cm: RegExpExecArray | null;
      while ((cm = classRe.exec(src)) !== null) {
        const cOpen = cm.index + cm[0].length - 1;
        const cBlock = extractBraceBlock(src, cOpen);
        if (!cBlock) continue;
        const fullClass = src.slice(cm.index, cBlock.endIdx + 1);
        const containsMain = cm.index <= mainMatch.index && cBlock.endIdx >= mainMatch.index;
        if (!containsMain) {
          helperClassesJs += transpileJavaClassBlock(fullClass);
        } else {
          // If the main class itself is instantiated via new Main() inside main, emit it too!
          const mainClassName = cm[1];
          if (new RegExp(`\\bnew\\s+${mainClassName}\\s*\\(`).test(body)) {
            helperClassesJs += transpileJavaClassBlock(fullClass);
          }
          // Extract static helper methods & static fields from main class
          const beforeMain = src.slice(cOpen + 1, mainMatch.index);
          const afterMain = src.slice(block.endIdx + 1, cBlock.endIdx);
          const siblingCode = `${beforeMain}\n${afterMain}`;

          const staticFieldRe = /(?:public\s+|private\s+|protected\s+)?static\s+(?:final\s+)?(?:int|double|float|long|boolean|String)\s+(\w+\s*=\s*[^;]+);/g;
          let sfm: RegExpExecArray | null;
          while ((sfm = staticFieldRe.exec(siblingCode)) !== null) {
            staticHelpers += `let ${sfm[1]};\n`;
          }

          const methodRe =
            /(?:public\s+|private\s+|protected\s+)?static\s+(?:<[^>{]+>\s+)?[\w[\]<>]+\s+(\w+)\s*\(([^)]*)\)(?:\s+throws\s+[^{]+)?\s*\{/g;
          let m: RegExpExecArray | null;
          while ((m = methodRe.exec(siblingCode)) !== null) {
            if (m[1] === 'main') continue;
            const mOpen = m.index + m[0].length - 1;
            const mBlock = extractBraceBlock(siblingCode, mOpen);
            if (mBlock) {
              const params = m[2]
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean)
                .map((p) => {
                  const isVarargs = p.includes('...');
                  const name = p.split(/\s+/).pop() || 'arg';
                  return isVarargs ? `...${name}` : name;
                })
                .join(', ');
              staticHelpers += `function ${m[1]}(${params}) { ${mBlock.body} }\n`;
            }
          }
        }
        classRe.lastIndex = cBlock.endIdx + 1;
      }
    }
  }

  let js = `${helperClassesJs}\n${staticHelpers}\n${body}`;

  // Convert Java 14+ switch expressions: String name = switch (day) { case 1, 7 -> "Weekend"; default -> "Unknown"; };
  js = js.replace(
    /=\s*switch\s*\(([^)]+)\)\s*\{([^}]+)\}\s*;/g,
    (_m, expr, casesBlock) => {
      const lines = casesBlock
        .split(';')
        .map((l: string) => l.trim())
        .filter(Boolean);
      const branches: string[] = [];
      let defExpr = 'undefined';
      for (const line of lines) {
        const dm = /^default\s*->\s*(.+)$/.exec(line);
        if (dm) {
          defExpr = dm[1].trim();
          continue;
        }
        const cm2 = /^case\s+(.+?)\s*->\s*(.+)$/.exec(line);
        if (cm2) {
          const vals = cm2[1]
            .split(',')
            .map((v: string) => v.trim())
            .filter(Boolean);
          branches.push(`[${vals.join(', ')}].includes(__sw) ? (${cm2[2].trim()})`);
        }
      }
      return `= ((__sw) => ${branches.length ? `${branches.join(' : ')} : (${defExpr})` : defExpr})(${expr});`;
    }
  );

  // Convert Java lambdas -> to JS =>
  js = js.replace(/\(([^()]*)\)\s*->/g, (_m, params) => {
    const cleanParams = params
      .split(',')
      .map((p: string) => p.trim())
      .filter(Boolean)
      .map((p: string) => p.split(/\s+/).pop() || p)
      .join(', ');
    return `(${cleanParams}) =>`;
  });
  js = js.replace(/\b(\w+)\s*->/g, '($1) =>');

  // Convert method references
  js = js
    .replace(/System\.out::println/g, '(x) => System.out.println(x)')
    .replace(/String::toUpperCase/g, '(x) => String(x).toUpperCase()')
    .replace(/Integer::sum/g, '(a, b) => a + b');

  // Collapse multiple sequential catch blocks into a single JS catch (e)
  // First normalize individual catch headers: catch (TypeA | TypeB e) -> catch (e)
  js = js.replace(/catch\s*\([^)]*\s+(\w+)\s*\)/g, 'catch ($1)');
  // Remove additional chained catch blocks after the first catch (keep first handler)
  let catchGuard = 0;
  while (/\}\s*catch\s*\(\w+\)\s*\{[\s\S]*?\}\s*catch\s*\(\w+\)\s*\{/.test(js) && catchGuard++ < 10) {
    const secondCatch = /\}\s*(catch\s*\(\w+\)\s*\{)/.exec(js);
    if (!secondCatch || secondCatch.index === undefined) break;
    // Find if there's another catch right after the first catch's closing brace
    const firstCatchIdx = js.indexOf('catch (');
    if (firstCatchIdx === -1) break;
    const firstOpen = js.indexOf('{', firstCatchIdx);
    const firstBlock = firstOpen >= 0 ? extractBraceBlock(js, firstOpen) : null;
    if (!firstBlock) break;
    const afterFirst = js.slice(firstBlock.endIdx + 1);
    const nextCatch = /^\s*catch\s*\(\w+\)\s*\{/.exec(afterFirst);
    if (!nextCatch) break;
    const nextOpen = firstBlock.endIdx + 1 + nextCatch[0].length - 1;
    const nextBlock = extractBraceBlock(js, nextOpen);
    if (!nextBlock) break;
    js = js.slice(0, firstBlock.endIdx + 1) + js.slice(nextBlock.endIdx + 1);
  }

  // Throw standard Java exception classes as Error
  js = js.replace(
    /throw\s+new\s+(?:ArithmeticException|IllegalArgumentException|IllegalStateException|RuntimeException|Exception|NullPointerException|IOException)\s*\(/g,
    'throw new Error('
  );

  // Enhanced for-each: for (Type item : arr) -> for (let item of arr)
  js = js.replace(
    /for\s*\(\s*(?:final\s+)?[\w.[\]<>]+(?:<[^>]+>)?\s+(\w+)\s*:\s*([^)]+)\)/g,
    'for (let $1 of $2)'
  );

  // Strip package prefixes on known java.* classes
  js = js
    .replace(/\bjava\.util\.concurrent\./g, '')
    .replace(/\bjava\.util\.function\./g, '')
    .replace(/\bjava\.util\.regex\./g, '')
    .replace(/\bjava\.util\./g, '')
    .replace(/\bjava\.time\.format\./g, '')
    .replace(/\bjava\.time\./g, '')
    .replace(/\bjava\.io\./g, '');

  // Strip generic type arguments on constructor calls: new ArrayList<String>(...) -> new ArrayList(...)
  js = js.replace(/\bnew\s+(\w+)\s*<[^>]*>\s*\(/g, 'new $1(');

  // Number suffixes: 5.99f, 19.99d, 15000000000L
  js = js.replace(/\b(\d+(?:\.\d+)?)[fFdDlL]\b/g, '$1');

  // Narrowing/widening casts: (int) x, (double) x, (char) x
  js = js.replace(/\(\s*int\s*\)\s*(\([^)]+\)|[\w.[\]()]+)/g, 'Math.trunc($1)');
  js = js.replace(/\(\s*(?:double|float|long|short|byte)\s*\)\s*(\([^)]+\)|[\w.[\]()]+)/g, 'Number($1)');
  js = js.replace(/\(\s*char\s*\)\s*(\([^)]+\)|[\w.[\]()]+)/g, 'String.fromCharCode($1)');

  // Array initializers: new int[]{1,2,3} or Type[] name = { ... }
  js = js.replace(/new\s+(?:int|double|float|long|String|char|boolean|\w+)\s*\[\s*\]\s*\{([^}]*)\}/g, '[$1]');
  js = js.replace(/new\s+(?:int|double|float|long)\s*\[(\d+)\]/g, 'new Array($1).fill(0)');
  js = js.replace(
    /\b(?:final[ \t]+)?(?:int|double|float|long|short|byte|boolean|char|String|var|Integer|Double|Character|\w+)[ \t]*\[\s*\][ \t]*\[\s*\][ \t]*(\w+)[ \t]*=[ \t]*\{([\s\S]*?)\};/g,
    (_m, name, inner) => `let ${name} = [${inner.replace(/\{/g, '[').replace(/\}/g, ']')}];`
  );
  js = js.replace(
    /\b(?:final[ \t]+)?(?:int|double|float|long|short|byte|boolean|char|String|var|Integer|Double|Character|\w+)[ \t]*\[\s*\][ \t]*(\w+)[ \t]*=[ \t]*\{([^}]*)\};/g,
    'let $1 = [$2];'
  );

  // Generic typed variable declarations: ArrayList<String> cars = ... / Map<String, Integer> ages = ...
  js = js.replace(
    /\b(?:final[ \t]+)?(?:ArrayList|LinkedList|List|HashSet|TreeSet|LinkedHashSet|Set|HashMap|TreeMap|LinkedHashMap|Map|Map\.Entry|Iterator|Optional|Function|Predicate|Box)[ \t]*<[^>]+>[ \t]+(?=[a-zA-Z_$])/g,
    'let '
  );

  // Standard typed variable declarations (use [ \t]+ so it never matches across newlines)
  js = js.replace(
    /\b(?:final[ \t]+)?(?:int|double|float|long|short|byte|boolean|char|String|StringBuilder|Integer|Double|Character|var|LocalDate|LocalTime|LocalDateTime|DateTimeFormatter|Pattern|Matcher|Runnable|Thread|Random|File|Main|Car|Person|Animal|Pig|Dog|OuterClass|Counter)[ \t]*(?:\[\s*\])?[ \t]+(?=[a-zA-Z_$])/g,
    'let '
  );

  // Common Java methods that differ slightly from JS
  js = js
    .replace(/\.length\(\)/g, '.length')
    .replace(/\.isEmpty\(\)/g, '.__isEmpty()')
    .replace(/\.equals\(/g, '.__equals(')
    .replace(/\.equalsIgnoreCase\(/g, '.__equalsIgnoreCase(')
    .replace(/\.compareTo\(/g, '.__compareTo(')
    .replace(/\.contains\(/g, '.__contains(')
    .replace(/\.replaceAll\(/g, '.__replaceAll(')
    .replace(/\.matches\(/g, '.__matches(')
    .replace(/\.split\(/g, '.__split(')
    .replace(/\.toCharArray\(\)/g, '.split("")');

  return js;
}

function executeJavaSandboxFallback(code: string, startTime: number): NotebookCellOutput {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];

  class JavaStringBuilder {
    private value: string;
    constructor(initial = '') {
      this.value = String(initial);
    }
    append(v: unknown) {
      this.value += String(v);
      return this;
    }
    insert(idx: number, v: unknown) {
      const s = String(v);
      this.value = this.value.slice(0, idx) + s + this.value.slice(idx);
      return this;
    }
    replace(start: number, end: number, v: unknown) {
      this.value = this.value.slice(0, start) + String(v) + this.value.slice(end);
      return this;
    }
    delete(start: number, end: number) {
      this.value = this.value.slice(0, start) + this.value.slice(end);
      return this;
    }
    reverse() {
      this.value = this.value.split('').reverse().join('');
      return this;
    }
    setCharAt(idx: number, ch: string) {
      const arr = this.value.split('');
      arr[idx] = String(ch)[0] || '';
      this.value = arr.join('');
      return this;
    }
    get length() {
      return this.value.length;
    }
    toString() {
      return this.value;
    }
  }

  class JavaList<T = unknown> {
    items: T[];
    constructor(init?: Iterable<T>) {
      this.items = init ? Array.from(init) : [];
    }
    add(a: unknown, b?: unknown) {
      if (b !== undefined && typeof a === 'number') {
        this.items.splice(a, 0, b as T);
      } else {
        this.items.push(a as T);
      }
      return true;
    }
    addFirst(v: T) {
      this.items.unshift(v);
    }
    addLast(v: T) {
      this.items.push(v);
    }
    get(i: number) {
      return this.items[i];
    }
    getFirst() {
      return this.items[0];
    }
    getLast() {
      return this.items[this.items.length - 1];
    }
    set(i: number, v: T) {
      this.items[i] = v;
    }
    remove(arg: unknown) {
      if (typeof arg === 'number') {
        return this.items.splice(arg, 1)[0];
      }
      const idx = this.items.indexOf(arg as T);
      if (idx >= 0) this.items.splice(idx, 1);
      return idx >= 0;
    }
    removeFirst() {
      return this.items.shift();
    }
    removeLast() {
      return this.items.pop();
    }
    removeIf(fn: (v: T) => boolean) {
      this.items = this.items.filter((x) => !fn(x));
    }
    size() {
      return this.items.length;
    }
    __isEmpty() {
      return this.items.length === 0;
    }
    __contains(v: T) {
      return this.items.includes(v);
    }
    indexOf(v: T) {
      return this.items.indexOf(v);
    }
    clear() {
      this.items.length = 0;
    }
    sort(cmp?: (a: T, b: T) => number) {
      if (cmp) this.items.sort(cmp);
      else this.items.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
    }
    forEach(fn: (v: T) => void) {
      this.items.forEach(fn);
    }
    iterator() {
      let i = 0;
      const list = this.items;
      return {
        hasNext: () => i < list.length,
        next: () => list[i++],
        remove: () => {
          list.splice(--i, 1);
        },
      };
    }
    [Symbol.iterator]() {
      return this.items[Symbol.iterator]();
    }
    toString() {
      return `[${this.items.join(', ')}]`;
    }
  }

  class JavaSet<T = unknown> {
    private set: Set<T>;
    private sorted: boolean;
    constructor(init?: Iterable<T>, sorted = false) {
      this.set = new Set(init ? Array.from(init) : []);
      this.sorted = sorted;
    }
    private ordered(): T[] {
      const arr = Array.from(this.set);
      if (this.sorted) {
        arr.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
      }
      return arr;
    }
    add(v: T) {
      const had = this.set.has(v);
      this.set.add(v);
      return !had;
    }
    remove(v: T) {
      return this.set.delete(v);
    }
    __contains(v: T) {
      return this.set.has(v);
    }
    size() {
      return this.set.size;
    }
    first() {
      return this.ordered()[0];
    }
    last() {
      const arr = this.ordered();
      return arr[arr.length - 1];
    }
    floor(v: number) {
      const arr = (this.ordered() as unknown as number[]).filter((x) => x <= v);
      return arr[arr.length - 1];
    }
    ceiling(v: number) {
      return (this.ordered() as unknown as number[]).find((x) => x >= v);
    }
    retainAll(other: JavaSet<T>) {
      for (const x of Array.from(this.set)) {
        if (!other.__contains(x)) this.set.delete(x);
      }
    }
    addAll(other: JavaSet<T>) {
      for (const x of other) this.set.add(x);
    }
    removeAll(other: JavaSet<T>) {
      for (const x of other) this.set.delete(x);
    }
    [Symbol.iterator]() {
      return this.ordered()[Symbol.iterator]();
    }
    toString() {
      return `[${this.ordered().join(', ')}]`;
    }
  }

  class JavaTreeSet<T = unknown> extends JavaSet<T> {
    constructor(init?: Iterable<T>) {
      super(init, true);
    }
  }

  class JavaMap<K = unknown, V = unknown> {
    private map: Map<K, V>;
    private sorted: boolean;
    constructor(init?: JavaMap<K, V>, sorted = false) {
      this.map = new Map(init ? init.rawEntries() : []);
      this.sorted = sorted;
    }
    rawEntries(): [K, V][] {
      const arr = Array.from(this.map.entries());
      if (this.sorted) arr.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
      return arr;
    }
    put(k: K, v: V) {
      this.map.set(k, v);
      return v;
    }
    putIfAbsent(k: K, v: V) {
      if (!this.map.has(k)) this.map.set(k, v);
    }
    get(k: K) {
      return this.map.get(k);
    }
    getOrDefault(k: K, def: V) {
      return this.map.has(k) ? this.map.get(k) : def;
    }
    containsKey(k: K) {
      return this.map.has(k);
    }
    remove(k: K) {
      return this.map.delete(k);
    }
    size() {
      return this.map.size;
    }
    keySet() {
      return this.rawEntries().map(([k]) => k);
    }
    values() {
      return this.rawEntries().map(([, v]) => v);
    }
    entrySet() {
      return this.rawEntries().map(([k, v]) => ({
        getKey: () => k,
        getValue: () => v,
        toString: () => `${String(k)}=${String(v)}`,
      }));
    }
    forEach(fn: (k: K, v: V) => void) {
      for (const [k, v] of this.rawEntries()) fn(k, v);
    }
    merge(k: K, v: V, fn: (a: V, b: V) => V) {
      if (this.map.has(k)) this.map.set(k, fn(this.map.get(k) as V, v));
      else this.map.set(k, v);
    }
    computeIfAbsent(k: K, fn: (k: K) => V) {
      if (!this.map.has(k)) this.map.set(k, fn(k));
      return this.map.get(k);
    }
    toString() {
      return `{${this.rawEntries().map(([k, v]) => `${String(k)}=${String(v)}`).join(', ')}}`;
    }
  }

  class JavaTreeMap<K = unknown, V = unknown> extends JavaMap<K, V> {
    constructor(init?: JavaMap<K, V>) {
      super(init, true);
    }
  }

  class JavaOptional<T = unknown> {
    private val: T | null | undefined;
    constructor(v: T | null | undefined) {
      this.val = v;
    }
    static of<U>(v: U) {
      return new JavaOptional(v);
    }
    static ofNullable<U>(v: U | null | undefined) {
      return new JavaOptional(v);
    }
    static empty<U>() {
      return new JavaOptional<U>(null);
    }
    isPresent() {
      return this.val !== null && this.val !== undefined;
    }
    get() {
      return this.val;
    }
    orElse(def: T) {
      return this.isPresent() ? this.val : def;
    }
    map<U>(fn: (v: T) => U) {
      return this.isPresent() ? new JavaOptional(fn(this.val as T)) : JavaOptional.empty<U>();
    }
    ifPresent(fn: (v: T) => void) {
      if (this.isPresent()) fn(this.val as T);
    }
  }

  const JavaMath = Object.assign(Object.create(Math), {
    cbrt: Math.cbrt,
    hypot: Math.hypot,
    toRadians: (deg: number) => (deg * Math.PI) / 180,
    addExact: (a: number, b: number) => a + b,
    floorMod: (x: number, y: number) => ((x % y) + y) % y,
  });

  const nowDate = new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const makeLocalDate = (d: Date) => ({
    plusDays: (n: number) => makeLocalDate(new Date(d.getTime() + n * 86400000)),
    getDayOfWeek: () => ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][d.getDay()],
    isLeapYear: () => (d.getFullYear() % 4 === 0 && d.getFullYear() % 100 !== 0) || d.getFullYear() % 400 === 0,
    toString: () => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
  });

  const arraysEquals = (a: unknown[], b: unknown[]) =>
    Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

  const sandbox: Record<string, unknown> = {
    __formatPrintf: formatPrintf,
    System: {
      out: {
        println: (val: unknown = '') => {
          stdoutChunks.push(`${String(val)}\n`);
        },
        print: (val: unknown = '') => {
          stdoutChunks.push(String(val));
        },
        printf: (fmt: string, ...args: unknown[]) => {
          stdoutChunks.push(formatPrintf(fmt, args));
        },
      },
    },
    Math: JavaMath,
    StringBuilder: JavaStringBuilder,
    ArrayList: JavaList,
    LinkedList: JavaList,
    HashSet: JavaSet,
    LinkedHashSet: JavaSet,
    TreeSet: JavaTreeSet,
    HashMap: JavaMap,
    LinkedHashMap: JavaMap,
    TreeMap: JavaTreeMap,
    Optional: JavaOptional,
    List: {
      of: (...args: unknown[]) => new JavaList(args),
    },
    Map: {
      of: (...args: unknown[]) => {
        const m = new JavaMap();
        for (let i = 0; i + 1 < args.length; i += 2) m.put(args[i], args[i + 1]);
        return m;
      },
    },
    Collections: {
      sort: (list: JavaList) => list.sort(),
      reverse: (list: JavaList) => list.items.reverse(),
      shuffle: (list: JavaList) => list.items.sort(() => Math.random() - 0.5),
      swap: (list: JavaList, i: number, j: number) => {
        const tmp = list.items[i];
        list.items[i] = list.items[j];
        list.items[j] = tmp;
      },
      frequency: (list: JavaList, val: unknown) => list.items.filter((x) => x === val).length,
      max: (list: JavaList<number>) => Math.max(...list.items),
      min: (list: JavaList<number>) => Math.min(...list.items),
      binarySearch: (list: JavaList, val: unknown) => list.items.indexOf(val),
      unmodifiableList: (list: JavaList) => list,
    },
    Comparator: {
      reverseOrder: () => (a: unknown, b: unknown) =>
        typeof a === 'number' && typeof b === 'number' ? b - a : String(b).localeCompare(String(a)),
      comparing: (fn: (x: unknown) => unknown) => {
        const cmp = (a: unknown, b: unknown) => {
          const av = fn(a);
          const bv = fn(b);
          return typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        };
        return Object.assign(cmp, {
          reversed: () => (a: unknown, b: unknown) => -cmp(a, b),
          thenComparing: (fn2: (x: unknown) => unknown) => (a: unknown, b: unknown) => {
            const first = cmp(a, b);
            if (first !== 0) return first;
            const av = fn2(a);
            const bv = fn2(b);
            return typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
          },
          thenComparingInt: (fn2: (x: unknown) => number) => (a: unknown, b: unknown) => {
            const first = cmp(a, b);
            return first !== 0 ? first : fn2(a) - fn2(b);
          },
        });
      },
      comparingInt: (fn: (x: unknown) => number) => {
        const cmp = (a: unknown, b: unknown) => fn(a) - fn(b);
        return Object.assign(cmp, { reversed: () => (a: unknown, b: unknown) => fn(b) - fn(a) });
      },
    },
    Thread: class {
      private fn?: () => void;
      constructor(task?: () => void) {
        this.fn = task;
      }
      run() {
        if (this.fn) this.fn();
      }
      start() {
        this.run();
      }
      join() {}
      static sleep() {}
      static currentThread() {
        return { getName: () => 'main-worker' };
      }
    },
    Pattern: {
      CASE_INSENSITIVE: 'i',
      compile: (pat: string, flags = '') => ({
        matcher: (input: string) => ({
          find: () => new RegExp(pat, flags).test(input),
        }),
      }),
    },
    Random: class {
      nextInt(bound: number) {
        return Math.floor(Math.random() * bound);
      }
    },
    LocalDate: {
      now: () => makeLocalDate(nowDate),
      of: (y: number, m: number, d: number) => makeLocalDate(new Date(y, m - 1, d)),
      parse: (s: string) => makeLocalDate(new Date(s)),
    },
    LocalTime: {
      now: () => `${pad2(nowDate.getHours())}:${pad2(nowDate.getMinutes())}:${pad2(nowDate.getSeconds())}`,
    },
    LocalDateTime: {
      now: () => ({
        format: () =>
          `${pad2(nowDate.getDate())}-${pad2(nowDate.getMonth() + 1)}-${nowDate.getFullYear()} ${pad2(nowDate.getHours())}:${pad2(nowDate.getMinutes())}:${pad2(nowDate.getSeconds())}`,
        toString: () => nowDate.toISOString(),
      }),
    },
    DateTimeFormatter: {
      ofPattern: (p: string) => p,
    },
    Integer: {
      parseInt: (s: string) => {
        const n = Number.parseInt(String(s), 10);
        if (Number.isNaN(n)) throw new Error(`NumberFormatException: For input string: "${s}"`);
        return n;
      },
      MAX_VALUE: 2147483647,
      MIN_VALUE: -2147483648,
    },
    Double: {
      parseDouble: (s: string) => Number.parseFloat(String(s)),
    },
    Arrays: {
      sort: (arr: unknown[]) =>
        arr.sort((a, b) =>
          typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
        ),
      fill: (arr: unknown[], val: unknown) => arr.fill(val),
      toString: (arr: unknown[]) => `[${arr.join(', ')}]`,
      asList: (...args: unknown[]) => new JavaList(args),
      copyOf: (arr: unknown[], len: number) => {
        const out = arr.slice(0, len);
        while (out.length < len) out.push(0);
        return out;
      },
      equals: arraysEquals,
      __equals: arraysEquals,
      stream: (arr: number[]) => ({
        sum: () => arr.reduce((a, b) => a + b, 0),
        average: () => ({ orElse: (d: number) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : d) }),
        distinct: () => ({ toArray: () => Array.from(new Set(arr)) }),
      }),
    },
  };

  const prelude = `
    String.valueOf = (v) => String(v);
    String.join = (delim, parts) => Array.from(parts).join(delim);
    String.format = (fmt, ...args) => __formatPrintf(fmt, args);
    String.prototype.__equals = function(other) { return String(this) === String(other); };
    String.prototype.__equalsIgnoreCase = function(other) { return String(this).toLowerCase() === String(other).toLowerCase(); };
    String.prototype.__compareTo = function(other) { const a = String(this), b = String(other); return a === b ? 0 : a < b ? -1 : 1; };
    String.prototype.__isEmpty = function() { return String(this).length === 0; };
    String.prototype.__contains = function(sub) { return String(this).includes(String(sub)); };
    String.prototype.__replaceAll = function(pat, rep) { return String(this).replace(new RegExp(pat, 'g'), rep); };
    String.prototype.__matches = function(pat) { return new RegExp('^(' + pat + ')$').test(String(this)); };
    String.prototype.__split = function(pat) { return String(this).split(new RegExp(pat)); };
    Error.prototype.getMessage = function() { return this.message; };
    Number.prototype.intValue = function() { return Math.trunc(Number(this)); };
    Number.prototype.doubleValue = function() { return Number(this); };
    Number.prototype.__compareTo = function(other) { const a = Number(this), b = Number(other); return a === b ? 0 : a < b ? -1 : 1; };
  `;

  try {
    const js = transpileSimpleJavaToJs(code);
    const ctx = vm.createContext(sandbox);
    vm.runInContext(`${prelude}\n${js}`, ctx, { timeout: 3000, filename: 'Main.java' });
    return {
      stdout: truncateText(stdoutChunks.join('').replace(/\n$/, '')),
      stderr: truncateText(stderrChunks.join('\n')),
      executionTimeMs: Date.now() - startTime,
      exitCode: 0,
      timestamp: new Date().toISOString(),
      executionCount: 1,
    };
  } catch (err) {
    return {
      stdout: truncateText(stdoutChunks.join('').replace(/\n$/, '')),
      stderr: `Java Sandbox Note: This snippet uses full-JDK syntax not supported in the lightweight sandbox (${
        err instanceof Error ? err.message : String(err)
      }). Compile locally with: javac Main.java && java Main`,
      executionTimeMs: Date.now() - startTime,
      exitCode: 1,
      timestamp: new Date().toISOString(),
      executionCount: 1,
    };
  }
}

async function executeCompiledOrExternalLanguage(
  sessionId: string,
  language: NotebookLanguage,
  code: string
): Promise<NotebookCellOutput> {
  const startTime = Date.now();
  const cap = getRuntimeCapabilities().find((c) => c.language === language);
  if (!cap || !cap.available) {
    return {
      stdout: '',
      stderr:
        cap?.note ||
        `Runtime for "${language}" is not installed on this execution host. Switch to Python, SQL, JavaScript, TypeScript, C, or C++.`,
      executionTimeMs: Date.now() - startTime,
      exitCode: 127,
      timestamp: new Date().toISOString(),
      executionCount: 1,
    };
  }

  const sessionDir = getSessionDirectory(sessionId);
  const env = buildSafeChildEnv(sessionDir);
  const runId = crypto.randomBytes(4).toString('hex');

  if (language === 'c' || language === 'cpp') {
    const ext = language === 'c' ? 'c' : 'cpp';
    const compiler = language === 'c' ? 'gcc' : 'g++';
    const srcFile = path.join(sessionDir, `cell_${runId}.${ext}`);
    const outFile = path.join(sessionDir, `cell_${runId}.out`);
    fs.writeFileSync(srcFile, code, 'utf-8');
    try {
      const compileRes = await runSubprocessCapture(
        compiler,
        [srcFile, ...(language === 'cpp' ? ['-std=c++17'] : []), '-O1', '-o', outFile, ...(language === 'c' ? ['-lm'] : [])],
        sessionDir,
        env,
        EXECUTION_TIMEOUT_MS
      );
      if (compileRes.exitCode !== 0) {
        return {
          stdout: compileRes.stdout,
          stderr: compileRes.stderr || 'Compilation failed.',
          executionTimeMs: Date.now() - startTime,
          exitCode: compileRes.exitCode,
          timestamp: new Date().toISOString(),
          executionCount: 1,
        };
      }
      const runRes = await runSubprocessCapture(outFile, [], sessionDir, env, EXECUTION_TIMEOUT_MS);
      return {
        stdout: runRes.stdout,
        stderr: runRes.stderr,
        executionTimeMs: Date.now() - startTime,
        exitCode: runRes.exitCode,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    } finally {
      try {
        if (fs.existsSync(srcFile)) fs.unlinkSync(srcFile);
        if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
      } catch {
        // ignore cleanup error
      }
    }
  }

  if (language === 'go') {
    const srcFile = path.join(sessionDir, `cell_${runId}.go`);
    fs.writeFileSync(srcFile, code, 'utf-8');
    try {
      const res = await runSubprocessCapture('go', ['run', srcFile], sessionDir, env, 12000);
      return {
        ...res,
        executionTimeMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    } finally {
      if (fs.existsSync(srcFile)) fs.unlinkSync(srcFile);
    }
  }

  if (language === 'r') {
    const srcFile = path.join(sessionDir, `cell_${runId}.R`);
    fs.writeFileSync(srcFile, code, 'utf-8');
    try {
      const res = await runSubprocessCapture('Rscript', [srcFile], sessionDir, env);
      return {
        ...res,
        executionTimeMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    } finally {
      if (fs.existsSync(srcFile)) fs.unlinkSync(srcFile);
    }
  }

  if (language === 'rust') {
    const srcFile = path.join(sessionDir, `cell_${runId}.rs`);
    const outFile = path.join(sessionDir, `cell_${runId}.rs.out`);
    fs.writeFileSync(srcFile, code, 'utf-8');
    try {
      const cRes = await runSubprocessCapture('rustc', [srcFile, '-o', outFile], sessionDir, env, 15000);
      if (cRes.exitCode !== 0) {
        return {
          ...cRes,
          executionTimeMs: Date.now() - startTime,
          timestamp: new Date().toISOString(),
          executionCount: 1,
        };
      }
      const rRes = await runSubprocessCapture(outFile, [], sessionDir, env);
      return {
        ...rRes,
        executionTimeMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    } finally {
      if (fs.existsSync(srcFile)) fs.unlinkSync(srcFile);
      if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
    }
  }

  if (language === 'java') {
    const hasJavac = probeBinary('javac', ['-version']).ok;
    if (!hasJavac) {
      return executeJavaSandboxFallback(code, startTime);
    }
    const runDir = path.join(sessionDir, `java_${runId}`);
    ensureDir(runDir);
    const srcFile = path.join(runDir, 'Main.java');
    fs.writeFileSync(srcFile, code, 'utf-8');
    try {
      const cRes = await runSubprocessCapture('javac', [srcFile], runDir, env, 12000);
      if (cRes.exitCode !== 0) {
        return {
          ...cRes,
          executionTimeMs: Date.now() - startTime,
          timestamp: new Date().toISOString(),
          executionCount: 1,
        };
      }
      const rRes = await runSubprocessCapture('java', ['-cp', runDir, 'Main'], runDir, env);
      return {
        ...rRes,
        executionTimeMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    } finally {
      fs.rmSync(runDir, { recursive: true, force: true });
    }
  }

  return {
    stdout: '',
    stderr: `Unsupported language "${language}".`,
    executionTimeMs: Date.now() - startTime,
    exitCode: 1,
    timestamp: new Date().toISOString(),
    executionCount: 1,
  };
}

// ============================================================================
// Session Kernel Pool Manager
// ============================================================================
const pythonKernels = new Map<string, PersistentSubprocessKernel>();
const nodeKernels = new Map<string, PersistentSubprocessKernel>();
const sqlKernels = new Map<string, PersistentSqlKernel>();

function sweepIdleKernels(): void {
  for (const [k, v] of pythonKernels.entries()) {
    if (v.isExpired()) {
      v.stop();
      pythonKernels.delete(k);
    }
  }
  for (const [k, v] of nodeKernels.entries()) {
    if (v.isExpired()) {
      v.stop();
      nodeKernels.delete(k);
    }
  }
  for (const [k, v] of sqlKernels.entries()) {
    if (v.isExpired()) {
      v.restart();
      sqlKernels.delete(k);
    }
  }
}

setInterval(sweepIdleKernels, 5 * 60 * 1000).unref();

export async function executeNotebookCode(params: {
  sessionId: string;
  language: NotebookLanguage;
  code: string;
}): Promise<NotebookCellOutput> {
  const { sessionId, language, code } = params;
  const safeId = sanitizeSessionId(sessionId);

  if (language === 'python') {
    const lines = code.split('\n');
    const pipLines = lines.filter((l) => /^\s*!pip3?\s+install\b/i.test(l));
    const codeLines = lines.filter((l) => !/^\s*!pip3?\s+install\b/i.test(l));

    let pipStdout = '';
    let pipStderr = '';
    if (pipLines.length > 0) {
      const pipRes = await handleControlledPipInstall(safeId, pipLines);
      pipStdout = pipRes.stdout;
      pipStderr = pipRes.stderr;
      if (!pipRes.ok) {
        return {
          stdout: pipStdout,
          stderr: pipStderr,
          executionTimeMs: 0,
          exitCode: pipRes.exitCode,
          timestamp: new Date().toISOString(),
          executionCount: 1,
        };
      }
    }

    const remainingCode = codeLines.join('\n').trim();
    if (!remainingCode) {
      return {
        stdout: pipStdout || 'Packages installed successfully.',
        stderr: pipStderr,
        executionTimeMs: 0,
        exitCode: 0,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    }

    let kernel = pythonKernels.get(safeId);
    if (!kernel) {
      kernel = new PersistentSubprocessKernel(safeId, 'python');
      pythonKernels.set(safeId, kernel);
    }
    const res = await kernel.execute(remainingCode);
    return {
      ...res,
      stdout: [pipStdout, res.stdout].filter(Boolean).join('\n'),
      stderr: [pipStderr, res.stderr].filter(Boolean).join('\n'),
    };
  }

  if (language === 'sql') {
    let kernel = sqlKernels.get(safeId);
    if (!kernel) {
      kernel = new PersistentSqlKernel();
      sqlKernels.set(safeId, kernel);
    }
    return kernel.execute(code);
  }

  if (language === 'javascript' || language === 'typescript') {
    let jsCode = code;
    if (language === 'typescript') {
      try {
        const transformed = transformSync(code, {
          loader: 'ts',
          format: 'cjs',
          target: 'es2022',
        });
        jsCode = transformed.code;
      } catch (err) {
        return {
          stdout: '',
          stderr: err instanceof Error ? err.message : String(err),
          executionTimeMs: 0,
          exitCode: 1,
          timestamp: new Date().toISOString(),
          executionCount: 1,
        };
      }
    }
    let kernel = nodeKernels.get(safeId);
    if (!kernel) {
      kernel = new PersistentSubprocessKernel(safeId, 'node');
      nodeKernels.set(safeId, kernel);
    }
    return kernel.execute(jsCode);
  }

  if (language === 'html') {
    const startMs = Date.now();
    const trimmed = code.trim();
    if (!trimmed) {
      return {
        stdout: '',
        stderr: 'HTML document is empty. Add tags such as <h1>Hello</h1> or <section>...</section>.',
        executionTimeMs: Date.now() - startMs,
        exitCode: 1,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    }

    const hasDocRoot = /<\s*(?:!doctype\s+html|html)\b/i.test(trimmed);
    const fullDoc = hasDocRoot
      ? trimmed
      : `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.55; margin: 0; padding: 18px; color: #0f172a; background: #ffffff; }
  table { border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 10px; }
</style>
</head>
<body>
${trimmed}
</body>
</html>`;

    const tagMatches = trimmed.match(/<([a-z][a-z0-9-]*)\b/gi) || [];
    const tagNames = tagMatches.map((m) => m.slice(1).toLowerCase());
    const headings = tagNames.filter((t) => /^h[1-6]$/.test(t)).length;
    const links = tagNames.filter((t) => t === 'a').length;
    const forms = tagNames.filter((t) => t === 'form' || t === 'input' || t === 'button').length;
    const media = tagNames.filter((t) => ['img', 'svg', 'canvas', 'video', 'audio', 'iframe'].includes(t)).length;
    const titleMatch = trimmed.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const titleSummary = titleMatch?.[1]?.trim() ? ` | title="${titleMatch[1].trim()}"` : '';

    const summary = [
      `HTML5 Rendered OK (${tagNames.length} elements parsed${titleSummary})`,
      `Structure: ${headings} heading(s), ${links} link(s), ${forms} form control(s), ${media} media/graphics element(s)`,
    ].join('\n');

    return {
      stdout: summary,
      stderr: '',
      html: fullDoc,
      executionTimeMs: Math.max(1, Date.now() - startMs),
      exitCode: 0,
      timestamp: new Date().toISOString(),
      executionCount: 1,
    };
  }

  if (language === 'css') {
    const startMs = Date.now();
    const trimmed = code.trim();
    if (!trimmed) {
      return {
        stdout: '',
        stderr: 'CSS stylesheet is empty. Add selectors and declarations such as body { color: #0f172a; }.',
        executionTimeMs: Date.now() - startMs,
        exitCode: 1,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    }

    // Check balanced curly braces for helpful quick CSS syntax diagnostics
    let depth = 0;
    let unbalanced = false;
    for (const ch of trimmed) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth < 0) {
          unbalanced = true;
          break;
        }
      }
    }
    if (unbalanced || depth !== 0) {
      return {
        stdout: '',
        stderr: 'CSS SyntaxError: Unbalanced curly braces { } in stylesheet.',
        executionTimeMs: Date.now() - startMs,
        exitCode: 1,
        timestamp: new Date().toISOString(),
        executionCount: 1,
      };
    }

    const strippedInlineStyle = trimmed
      .replace(/<\/?style[^>]*>/gi, '')
      .replace(/<\/?(?:html|head|body)[^>]*>/gi, '');

    const fullDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  *, *::before, *::after { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 16px; background: #f8fafc; color: #0f172a; }
  .preview-shell { display: grid; gap: 12px; }
  .demo-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .box, .card, .item, .col, .cell { padding: 12px 16px; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff; }
  .container, .flex, .row, .grid { gap: 10px; padding: 10px; border: 1px dashed #94a3b8; border-radius: 8px; }
  ${strippedInlineStyle}
</style>
</head>
<body>
  <div class="preview-shell">
    <header class="header">
      <nav class="nav topnav"><a href="#top" class="active">Home</a> <a href="#about">Docs</a> <a href="#cards">Examples</a></nav>
      <h1>CSS Live Showcase</h1>
      <h2>Selector, Layout &amp; Component Preview</h2>
    </header>
    <main class="main">
      <p id="para1" class="intro center one">Styled paragraph element demonstrating typography, spacing, and cascade rules.</p>
      <div class="container flex row grid">
        <div class="box item col card item1">Item 1 (.item / .card)</div>
        <div class="box item col card item2 wide">Item 2 (.item2 / .wide)</div>
        <div class="box item col card item3">Item 3 (.item3)</div>
      </div>
      <div class="demo-row">
        <button type="button" class="btn">Primary Button (.btn)</button>
        <a href="#btn" class="btn">Link Button (a.btn)</a>
        <div class="tooltip parent badge">Hover Target <span class="tip badge">Tooltip</span></div>
      </div>
      <ul><li>First styled list item</li><li>Second styled list item</li></ul>
      <table class="wrap">
        <thead><tr><th>Property</th><th>Status</th></tr></thead>
        <tbody><tr><td>Cascade</td><td>Active</td></tr><tr><td>Layout</td><td>Rendered</td></tr></tbody>
      </table>
    </main>
    <footer class="footer"><small>CSS3 Live Sandbox Preview</small></footer>
  </div>
</body>
</html>`;

    const ruleMatches = strippedInlineStyle.match(/[^{}\n]+\{[^}]*\}/g) || [];
    const propMatches = strippedInlineStyle.match(/[a-z-]+\s*:/gi) || [];
    const mediaCount = (strippedInlineStyle.match(/@media\b/gi) || []).length;
    const summary = [
      `CSS3 Applied OK (${ruleMatches.length} rule block(s), ${propMatches.length} declaration(s)${mediaCount ? `, ${mediaCount} @media rule(s)` : ''})`,
      'Live styled HTML preview rendered below.',
    ].join('\n');

    return {
      stdout: summary,
      stderr: '',
      html: fullDoc,
      executionTimeMs: Math.max(1, Date.now() - startMs),
      exitCode: 0,
      timestamp: new Date().toISOString(),
      executionCount: 1,
    };
  }

  return executeCompiledOrExternalLanguage(safeId, language, code);
}

export function stopNotebookKernel(sessionId: string): void {
  const safeId = sanitizeSessionId(sessionId);
  pythonKernels.get(safeId)?.stop();
  nodeKernels.get(safeId)?.stop();
}

export function restartNotebookKernel(sessionId: string): void {
  const safeId = sanitizeSessionId(sessionId);
  pythonKernels.get(safeId)?.restart();
  nodeKernels.get(safeId)?.restart();
  sqlKernels.get(safeId)?.restart();
}

export function disposeNotebookKernel(sessionId: string): void {
  const safeId = sanitizeSessionId(sessionId);
  pythonKernels.get(safeId)?.stop();
  pythonKernels.delete(safeId);
  nodeKernels.get(safeId)?.stop();
  nodeKernels.delete(safeId);
  sqlKernels.delete(safeId);
  const sessionDir = path.join(BASE_SANDBOX_ROOT, safeId);
  try {
    if (fs.existsSync(sessionDir)) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
    }
  } catch {
    // ignore cleanup errors
  }
}

// ============================================================================
// Confined Per-Session File Explorer (strict path.resolve + path.sep boundary)
// ============================================================================
function resolveConfinedSessionFile(sessionId: string, rawFileName: string): string {
  const sessionDir = getSessionDirectory(sessionId);
  const baseName = path.basename(rawFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!baseName || baseName.startsWith('.') || baseName.length > 80) {
    throw new Error('Invalid file name. Use alphanumeric names with standard extensions.');
  }
  const resolved = path.resolve(sessionDir, baseName);
  if (!resolved.startsWith(sessionDir + path.sep)) {
    throw new Error('Access outside session directory is prohibited.');
  }
  return resolved;
}

export function listSessionFiles(sessionId: string): NotebookFileEntry[] {
  const sessionDir = getSessionDirectory(sessionId);
  const entries = fs.readdirSync(sessionDir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => {
      const st = fs.statSync(path.join(sessionDir, e.name));
      return {
        name: e.name,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function writeSessionFile(
  sessionId: string,
  fileName: string,
  content: string
): NotebookFileEntry {
  const existing = listSessionFiles(sessionId);
  if (existing.length >= MAX_FILES_PER_SESSION && !existing.some((f) => f.name === fileName)) {
    throw new Error(`Maximum ${MAX_FILES_PER_SESSION} files per notebook session exceeded.`);
  }
  if (Buffer.byteLength(content, 'utf-8') > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds 512 KB workspace limit.');
  }
  const filePath = resolveConfinedSessionFile(sessionId, fileName);
  fs.writeFileSync(filePath, content, 'utf-8');
  const st = fs.statSync(filePath);
  return {
    name: path.basename(filePath),
    sizeBytes: st.size,
    updatedAt: st.mtime.toISOString(),
  };
}

export function readSessionFile(sessionId: string, fileName: string): string {
  const filePath = resolveConfinedSessionFile(sessionId, fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error('File not found in workspace.');
  }
  return fs.readFileSync(filePath, 'utf-8');
}

export function deleteSessionFile(sessionId: string, fileName: string): void {
  const filePath = resolveConfinedSessionFile(sessionId, fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

export function shutdownAllKernels(): void {
  for (const k of pythonKernels.values()) k.stop();
  for (const k of nodeKernels.values()) k.stop();
  for (const k of sqlKernels.values()) k.restart();
  pythonKernels.clear();
  nodeKernels.clear();
  sqlKernels.clear();
}
