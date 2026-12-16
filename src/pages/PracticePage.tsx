import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { executeCode, type ExecutionResult } from '../lib/sandbox';
import type { CodingLanguage } from '../types';

interface PracticeChallenge {
  id: string;
  title: string;
  prompt: string;
  starterCode: string;
  solutionCode: string;
  hint: string;
  expectedOutput: string;
  sqlSetup?: string;
}

interface PracticeDeck {
  id: string;
  title: string;
  technology: string;
  language: CodingLanguage;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  xpReward: number;
  description: string;
  challenges: PracticeChallenge[];
}

const PRACTICE_DECKS: PracticeDeck[] = [
  {
    id: 'python-daily-sprint',
    title: 'Python Daily Coding Sprint',
    technology: 'Python',
    language: 'python',
    difficulty: 'Beginner',
    durationMinutes: 5,
    xpReward: 100,
    description: 'Sharpen lists, comprehensions, dictionaries, strings, and functions in 5 rapid browser exercises.',
    challenges: [
      {
        id: 'py-1',
        title: 'Filter Positive Revenue',
        prompt: 'Keep only numbers greater than 0 from `sales = [-20, 45, 0, 110, -5, 80]` and print their sum.',
        starterCode: `sales = [-20, 45, 0, 110, -5, 80]\n# Compute total of positive values and print it\ntotal = 0\nprint(total)\n`,
        solutionCode: `sales = [-20, 45, 0, 110, -5, 80]\ntotal = sum(x for x in sales if x > 0)\nprint(total)\n`,
        hint: 'Use a generator expression inside sum(): sum(x for x in sales if x > 0).',
        expectedOutput: '235',
      },
      {
        id: 'py-2',
        title: 'Normalize Usernames',
        prompt: 'Strip spaces and convert each name in `raw = [" Alice ", "BOB", " charlie"]` to lowercase, then print the list.',
        starterCode: `raw = [" Alice ", "BOB", " charlie"]\nclean = []\nprint(clean)\n`,
        solutionCode: `raw = [" Alice ", "BOB", " charlie"]\nclean = [name.strip().lower() for name in raw]\nprint(clean)\n`,
        hint: 'Chain .strip().lower() inside a list comprehension.',
        expectedOutput: "['alice', 'bob', 'charlie']",
      },
      {
        id: 'py-3',
        title: 'Count Word Frequency',
        prompt: 'Count how many times `"sql"` appears in `tags = ["python", "sql", "java", "sql", "sql"]` and print the count.',
        starterCode: `tags = ["python", "sql", "java", "sql", "sql"]\ncount = 0\nprint(count)\n`,
        solutionCode: `tags = ["python", "sql", "java", "sql", "sql"]\ncount = tags.count("sql")\nprint(count)\n`,
        hint: 'Lists have a built-in .count(value) method.',
        expectedOutput: '3',
      },
      {
        id: 'py-4',
        title: 'Dictionary Lookup with Default',
        prompt: 'Read `"java"` from `scores = {"python": 95, "sql": 88}` using `.get()` with default `70` and print it.',
        starterCode: `scores = {"python": 95, "sql": 88}\njava_score = 0\nprint(java_score)\n`,
        solutionCode: `scores = {"python": 95, "sql": 88}\njava_score = scores.get("java", 70)\nprint(java_score)\n`,
        hint: 'Use scores.get("java", 70) so missing keys return 70 safely.',
        expectedOutput: '70',
      },
      {
        id: 'py-5',
        title: 'Square Even Numbers',
        prompt: 'Create a list of squares for even numbers in `[1, 2, 3, 4, 5, 6]` and print it.',
        starterCode: `nums = [1, 2, 3, 4, 5, 6]\nsquares = []\nprint(squares)\n`,
        solutionCode: `nums = [1, 2, 3, 4, 5, 6]\nsquares = [n * n for n in nums if n % 2 == 0]\nprint(squares)\n`,
        hint: 'Filter with `if n % 2 == 0` and transform with `n * n`.',
        expectedOutput: '[4, 16, 36]',
      },
    ],
  },
  {
    id: 'sql-queries-drill',
    title: 'SQL Filtering & Aggregation Drill',
    technology: 'SQL',
    language: 'sql',
    difficulty: 'Intermediate',
    durationMinutes: 5,
    xpReward: 120,
    description: 'Practice SELECT, WHERE, GROUP BY, ORDER BY, and aggregate queries against a live SQLite table.',
    challenges: [
      {
        id: 'sql-1',
        title: 'Filter Active Customers',
        prompt: 'Return the `name` column of customers from `Germany` ordered alphabetically.',
        sqlSetup: `CREATE TABLE customers (id INTEGER, name TEXT, country TEXT, spend INTEGER);
INSERT INTO customers VALUES (1,'Lena','Germany',420),(2,'Marco','Italy',290),(3,'Alex','Germany',610),(4,'Priya','India',540);`,
        starterCode: `-- Select customer names from Germany ordered A-Z\nSELECT name FROM customers;\n`,
        solutionCode: `SELECT name FROM customers WHERE country = 'Germany' ORDER BY name ASC;`,
        hint: "Add WHERE country = 'Germany' ORDER BY name ASC.",
        expectedOutput: 'Alex',
      },
      {
        id: 'sql-2',
        title: 'Total Revenue by Country',
        prompt: 'Compute `SUM(spend)` for customers in `Germany`.',
        sqlSetup: `CREATE TABLE customers (id INTEGER, name TEXT, country TEXT, spend INTEGER);
INSERT INTO customers VALUES (1,'Lena','Germany',420),(2,'Marco','Italy',290),(3,'Alex','Germany',610),(4,'Priya','India',540);`,
        starterCode: `SELECT SUM(spend) AS total_spend FROM customers;\n`,
        solutionCode: `SELECT SUM(spend) AS total_spend FROM customers WHERE country = 'Germany';`,
        hint: "Filter with WHERE country = 'Germany' before aggregating.",
        expectedOutput: '1030',
      },
      {
        id: 'sql-3',
        title: 'Highest Spending Customer',
        prompt: 'Return the single highest-spending customer `name` using `ORDER BY` and `LIMIT 1`.',
        sqlSetup: `CREATE TABLE customers (id INTEGER, name TEXT, country TEXT, spend INTEGER);
INSERT INTO customers VALUES (1,'Lena','Germany',420),(2,'Marco','Italy',290),(3,'Alex','Germany',610),(4,'Priya','India',540);`,
        starterCode: `SELECT name FROM customers LIMIT 1;\n`,
        solutionCode: `SELECT name FROM customers ORDER BY spend DESC LIMIT 1;`,
        hint: 'Sort by spend DESC before LIMIT 1.',
        expectedOutput: 'Alex',
      },
      {
        id: 'sql-4',
        title: 'Count High-Value Orders',
        prompt: 'Count how many customers have `spend >= 400`.',
        sqlSetup: `CREATE TABLE customers (id INTEGER, name TEXT, country TEXT, spend INTEGER);
INSERT INTO customers VALUES (1,'Lena','Germany',420),(2,'Marco','Italy',290),(3,'Alex','Germany',610),(4,'Priya','India',540);`,
        starterCode: `SELECT COUNT(*) AS high_value FROM customers;\n`,
        solutionCode: `SELECT COUNT(*) AS high_value FROM customers WHERE spend >= 400;`,
        hint: 'Add WHERE spend >= 400.',
        expectedOutput: '3',
      },
      {
        id: 'sql-5',
        title: 'Distinct Countries Count',
        prompt: 'Count the number of unique countries in `customers`.',
        sqlSetup: `CREATE TABLE customers (id INTEGER, name TEXT, country TEXT, spend INTEGER);
INSERT INTO customers VALUES (1,'Lena','Germany',420),(2,'Marco','Italy',290),(3,'Alex','Germany',610),(4,'Priya','India',540);`,
        starterCode: `SELECT COUNT(country) FROM customers;\n`,
        solutionCode: `SELECT COUNT(DISTINCT country) FROM customers;`,
        hint: 'Place DISTINCT inside COUNT(DISTINCT country).',
        expectedOutput: '3',
      },
    ],
  },
  {
    id: 'java-core-practice',
    title: 'Java Loops, Arrays & Methods Sprint',
    technology: 'Java',
    language: 'java',
    difficulty: 'Intermediate',
    durationMinutes: 6,
    xpReward: 120,
    description: 'Practice core Java syntax, arithmetic, conditionals, arrays, and string operations interactively.',
    challenges: [
      {
        id: 'java-1',
        title: 'Sum of Array Elements',
        prompt: 'Compute and print the sum of `{10, 20, 30, 40}` using `System.out.println`.',
        starterCode: `public class Main {\n  public static void main(String[] args) {\n    int[] nums = {10, 20, 30, 40};\n    int sum = 0;\n    // Add all elements\n    System.out.println(sum);\n  }\n}\n`,
        solutionCode: `public class Main {\n  public static void main(String[] args) {\n    int[] nums = {10, 20, 30, 40};\n    int sum = 0;\n    for (int n : nums) sum += n;\n    System.out.println(sum);\n  }\n}\n`,
        hint: 'Use an enhanced for loop: for (int n : nums) sum += n;',
        expectedOutput: '100',
      },
      {
        id: 'java-2',
        title: 'Even or Odd Ternary',
        prompt: 'Print `"Even"` if `n = 14` is divisible by 2, otherwise `"Odd"`.',
        starterCode: `public class Main {\n  public static void main(String[] args) {\n    int n = 14;\n    String result = "";\n    System.out.println(result);\n  }\n}\n`,
        solutionCode: `public class Main {\n  public static void main(String[] args) {\n    int n = 14;\n    String result = (n % 2 == 0) ? "Even" : "Odd";\n    System.out.println(result);\n  }\n}\n`,
        hint: 'Use the ternary operator: (n % 2 == 0) ? "Even" : "Odd".',
        expectedOutput: 'Even',
      },
      {
        id: 'java-3',
        title: 'Uppercase Domain String',
        prompt: 'Convert `"tech.com"` to uppercase and print it.',
        starterCode: `public class Main {\n  public static void main(String[] args) {\n    String site = "tech.com";\n    System.out.println(site);\n  }\n}\n`,
        solutionCode: `public class Main {\n  public static void main(String[] args) {\n    String site = "tech.com";\n    System.out.println(site.toUpperCase());\n  }\n}\n`,
        hint: 'Call site.toUpperCase() inside System.out.println().',
        expectedOutput: 'TECH.COM',
      },
      {
        id: 'java-4',
        title: 'Maximum Value Helper',
        prompt: 'Print the larger of `42` and `89` using `Math.max`.',
        starterCode: `public class Main {\n  public static void main(String[] args) {\n    int a = 42, b = 89;\n    System.out.println(0);\n  }\n}\n`,
        solutionCode: `public class Main {\n  public static void main(String[] args) {\n    int a = 42, b = 89;\n    System.out.println(Math.max(a, b));\n  }\n}\n`,
        hint: 'Use Math.max(a, b).',
        expectedOutput: '89',
      },
      {
        id: 'java-5',
        title: 'Factorial of 5',
        prompt: 'Calculate `5!` (factorial of 5) using a loop and print the result (`120`).',
        starterCode: `public class Main {\n  public static void main(String[] args) {\n    int fact = 1;\n    // Multiply 1 * 2 * 3 * 4 * 5\n    System.out.println(fact);\n  }\n}\n`,
        solutionCode: `public class Main {\n  public static void main(String[] args) {\n    int fact = 1;\n    for (int i = 2; i <= 5; i++) fact *= i;\n    System.out.println(fact);\n  }\n}\n`,
        hint: 'Loop from i = 2 to i <= 5 multiplying fact *= i.',
        expectedOutput: '120',
      },
    ],
  },
  {
    id: 'js-data-transforms',
    title: 'JavaScript Array & JSON Practice',
    technology: 'JavaScript',
    language: 'javascript',
    difficulty: 'Beginner',
    durationMinutes: 5,
    xpReward: 100,
    description: 'Practice map, filter, reduce, and object transforms in live JavaScript exercises.',
    challenges: [
      {
        id: 'js-1',
        title: 'Double Prices',
        prompt: 'Double every value in `[10, 20, 30]` using `.map()` and log `JSON.stringify(doubled)`.',
        starterCode: `const prices = [10, 20, 30];\nconst doubled = prices;\nconsole.log(JSON.stringify(doubled));\n`,
        solutionCode: `const prices = [10, 20, 30];\nconst doubled = prices.map((p) => p * 2);\nconsole.log(JSON.stringify(doubled));\n`,
        hint: 'Use prices.map((p) => p * 2).',
        expectedOutput: '[20,40,60]',
      },
      {
        id: 'js-2',
        title: 'Sum with Reduce',
        prompt: 'Compute the total of `[5, 15, 25, 55]` with `.reduce()` and log it.',
        starterCode: `const nums = [5, 15, 25, 55];\nconst total = 0;\nconsole.log(total);\n`,
        solutionCode: `const nums = [5, 15, 25, 55];\nconst total = nums.reduce((acc, n) => acc + n, 0);\nconsole.log(total);\n`,
        hint: 'Use nums.reduce((acc, n) => acc + n, 0).',
        expectedOutput: '100',
      },
      {
        id: 'js-3',
        title: 'Filter Passing Scores',
        prompt: 'Count how many scores in `[45, 72, 88, 61, 95]` are `>= 70` and log the count.',
        starterCode: `const scores = [45, 72, 88, 61, 95];\nconst passed = 0;\nconsole.log(passed);\n`,
        solutionCode: `const scores = [45, 72, 88, 61, 95];\nconst passed = scores.filter((s) => s >= 70).length;\nconsole.log(passed);\n`,
        hint: 'Use scores.filter((s) => s >= 70).length.',
        expectedOutput: '3',
      },
      {
        id: 'js-4',
        title: 'Extract Active Emails',
        prompt: 'Log the email of the user whose `active` flag is `true`.',
        starterCode: `const users = [{ email: "a@tech.com", active: false }, { email: "b@tech.com", active: true }];\nconst email = "";\nconsole.log(email);\n`,
        solutionCode: `const users = [{ email: "a@tech.com", active: false }, { email: "b@tech.com", active: true }];\nconst email = users.find((u) => u.active)?.email || "";\nconsole.log(email);\n`,
        hint: 'Use users.find((u) => u.active).email.',
        expectedOutput: 'b@tech.com',
      },
      {
        id: 'js-5',
        title: 'Unique Tags Count',
        prompt: 'Log the number of unique items in `["py", "sql", "py", "java", "sql"]`.',
        starterCode: `const tags = ["py", "sql", "py", "java", "sql"];\nconst uniqueCount = 0;\nconsole.log(uniqueCount);\n`,
        solutionCode: `const tags = ["py", "sql", "py", "java", "sql"];\nconst uniqueCount = new Set(tags).size;\nconsole.log(uniqueCount);\n`,
        hint: 'Wrap the array in new Set(tags) and read .size.',
        expectedOutput: '3',
      },
    ],
  },
  {
    id: 'cpp-stl-practice',
    title: 'C++17 Loops, Vectors & Functions Sprint',
    technology: 'C++',
    language: 'cpp',
    difficulty: 'Intermediate',
    durationMinutes: 6,
    xpReward: 130,
    description: 'Practice C++17 variables, vectors, loops, algorithms, and console output compiled live with g++.',
    challenges: [
      {
        id: 'cpp-1',
        title: 'Sum a Vector with Range-Based For',
        prompt: 'Compute and print the sum of `{10, 20, 30, 40}` (`100`) using `cout`.',
        starterCode: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> nums = {10, 20, 30, 40};\n    int sum = 0;\n    // Add elements\n    cout << sum << "\\n";\n    return 0;\n}\n`,
        solutionCode: `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> nums = {10, 20, 30, 40};\n    int sum = 0;\n    for (int n : nums) sum += n;\n    cout << sum << "\\n";\n    return 0;\n}\n`,
        hint: 'Use a range-based for loop: for (int n : nums) sum += n;',
        expectedOutput: '100',
      },
      {
        id: 'cpp-2',
        title: 'Maximum Element in Vector',
        prompt: 'Sort `v = {9, 2, 7, 4}` ascending with `sort(v.begin(), v.end())` and print the largest element (`9`).',
        starterCode: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    vector<int> v = {9, 2, 7, 4};\n    // Sort v and print v.back()\n    cout << 0 << "\\n";\n    return 0;\n}\n`,
        solutionCode: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    vector<int> v = {9, 2, 7, 4};\n    sort(v.begin(), v.end());\n    cout << v.back() << "\\n";\n    return 0;\n}\n`,
        hint: 'Call sort(v.begin(), v.end()); then print v.back().',
        expectedOutput: '9',
      },
      {
        id: 'cpp-3',
        title: 'Reference Swap Helper',
        prompt: 'Swap `a = 5` and `b = 12` using `swap(a, b)` and print `12 5`.',
        starterCode: `#include <iostream>\n#include <utility>\nusing namespace std;\n\nint main() {\n    int a = 5, b = 12;\n    // Swap a and b\n    cout << a << " " << b << "\\n";\n    return 0;\n}\n`,
        solutionCode: `#include <iostream>\n#include <utility>\nusing namespace std;\n\nint main() {\n    int a = 5, b = 12;\n    swap(a, b);\n    cout << a << " " << b << "\\n";\n    return 0;\n}\n`,
        hint: 'Call swap(a, b); before cout.',
        expectedOutput: '12 5',
      },
    ],
  },
  {
    id: 'html5-semantic-sprint',
    title: 'HTML5 Semantic Elements & Forms Sprint',
    technology: 'HTML',
    language: 'html',
    difficulty: 'Beginner',
    durationMinutes: 5,
    xpReward: 100,
    description: 'Practice semantic HTML5 tags, lists, links, and accessible structure with live DOM preview.',
    challenges: [
      {
        id: 'html-1',
        title: 'Semantic Heading & Paragraph',
        prompt: 'Create a `<section>` with an `<h1>` heading and `<p>` description inside.',
        starterCode: `<!-- Build a semantic section with h1 and p -->\n<div>Placeholder</div>\n`,
        solutionCode: `<section>\n  <h1>HTML5 Mastery</h1>\n  <p>Semantic tags clarify document meaning.</p>\n</section>\n`,
        hint: 'Wrap <h1> and <p> inside <section>...</section>.',
        expectedOutput: 'HTML5 Rendered OK',
      },
      {
        id: 'html-2',
        title: 'Accessible Email Input Form',
        prompt: 'Build a `<form>` with a `<label>` and `<input type="email" required>` plus a submit button.',
        starterCode: `<form>\n  <!-- Add label, email input, and button -->\n</form>\n`,
        solutionCode: `<form>\n  <label for="email">Email</label>\n  <input id="email" type="email" required />\n  <button type="submit">Join</button>\n</form>\n`,
        hint: 'Include <label>, <input type="email" required>, and <button>.',
        expectedOutput: 'HTML5 Rendered OK',
      },
    ],
  },
  {
    id: 'css3-layout-sprint',
    title: 'CSS3 Flexbox, Grid & Styling Sprint',
    technology: 'CSS',
    language: 'css',
    difficulty: 'Beginner',
    durationMinutes: 5,
    xpReward: 100,
    description: 'Practice CSS selectors, Flexbox alignment, Grid tracks, and smooth transitions against a live showcase.',
    challenges: [
      {
        id: 'css-1',
        title: 'Flexbox Card Container',
        prompt: 'Style `.container` with `display: flex; gap: 16px; justify-content: center;`.',
        starterCode: `.container {\n  /* Add Flexbox layout properties */\n}\n`,
        solutionCode: `.container {\n  display: flex;\n  gap: 16px;\n  justify-content: center;\n}\n`,
        hint: 'Set display: flex; gap: 16px; justify-content: center;.',
        expectedOutput: 'CSS3 Applied OK',
      },
      {
        id: 'css-2',
        title: 'Responsive 3-Column Grid',
        prompt: 'Style `.grid` with `display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;`.',
        starterCode: `.grid {\n  /* Configure 3 equal columns */\n}\n`,
        solutionCode: `.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n`,
        hint: 'Use display: grid and grid-template-columns: repeat(3, 1fr).',
        expectedOutput: 'CSS3 Applied OK',
      },
    ],
  },
];

export function PracticePage() {
  const { theme, profile, awardPracticeXp, showToast } = useApp();
  const [techFilter, setTechFilter] = useState<string>('All');
  const [activeDeck, setActiveDeck] = useState<PracticeDeck | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [code, setCode] = useState('');
  const [output, setOutput] = useState<ExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [hintPenalty, setHintPenalty] = useState(0);
  const [deckCompleted, setDeckCompleted] = useState(false);

  const completedDecks = useMemo<string[]>(() => {
    try {
      const raw = localStorage.getItem('tech_completed_practice_decks');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, [deckCompleted]);

  const filteredDecks = useMemo(() => {
    if (techFilter === 'All') return PRACTICE_DECKS;
    return PRACTICE_DECKS.filter((d) => d.technology === techFilter);
  }, [techFilter]);

  const startDeck = (deck: PracticeDeck) => {
    setActiveDeck(deck);
    setStepIdx(0);
    setCode(deck.challenges[0].starterCode);
    setOutput(null);
    setPassedIds([]);
    setShowHint(false);
    setHintPenalty(0);
    setDeckCompleted(false);
  };

  const challenge = activeDeck ? activeDeck.challenges[stepIdx] : null;
  const isCurrentPassed = challenge ? passedIds.includes(challenge.id) : false;

  const extractOutputText = (res: ExecutionResult): string => {
    if (res.sqlTables && res.sqlTables.length > 0) {
      return res.sqlTables
        .flatMap((t) => t.values.flatMap((r) => r.map((v) => String(v ?? ''))))
        .join(' ');
    }
    return (res.stdout || '').trim();
  };

  const handleRunAndCheck = async () => {
    if (!activeDeck || !challenge) return;
    setRunning(true);
    try {
      const res = await executeCode(activeDeck.language, code, challenge.sqlSetup);
      setOutput(res);
      const rendered = extractOutputText(res);
      if (!res.stderr && rendered.includes(challenge.expectedOutput)) {
        if (!passedIds.includes(challenge.id)) {
          setPassedIds((prev) => [...prev, challenge.id]);
        }
        showToast('Correct output! Ready for the next drill.', 'success');
      } else if (!res.stderr) {
        showToast(`Output did not match expected result (${challenge.expectedOutput}).`, 'info');
      }
    } finally {
      setRunning(false);
    }
  };

  const handleNextChallenge = async () => {
    if (!activeDeck) return;
    if (stepIdx < activeDeck.challenges.length - 1) {
      const next = stepIdx + 1;
      setStepIdx(next);
      setCode(activeDeck.challenges[next].starterCode);
      setOutput(null);
      setShowHint(false);
    } else {
      const earned = Math.max(20, activeDeck.xpReward - hintPenalty);
      setDeckCompleted(true);
      try {
        const nextSet = Array.from(new Set([...completedDecks, activeDeck.id]));
        localStorage.setItem('tech_completed_practice_decks', JSON.stringify(nextSet));
      } catch {
        // Ignore storage error
      }
      await awardPracticeXp(earned, activeDeck.durationMinutes, `${activeDeck.title} completed`);
    }
  };

  if (activeDeck && deckCompleted) {
    const earned = Math.max(20, activeDeck.xpReward - hintPenalty);
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-[#0D0D0D] border-2 border-[#B91C1C]/40 rounded-2xl p-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#B91C1C] text-white flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
              Daily Practice Complete
            </p>
            <h1 className="font-display text-3xl font-bold text-black dark:text-white mt-1">
              {activeDeck.title}
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2">
              You solved {passedIds.length} of {activeDeck.challenges.length} live coding drills and earned{' '}
              <strong className="font-mono text-black dark:text-white">+{earned} XP</strong> toward your daily goal.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveDeck(null)}
              className="px-5 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-sm font-semibold text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              More Practice Decks
            </button>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-sm font-semibold"
            >
              Back to Learn Hub
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (activeDeck && challenge) {
    const pct = Math.round(((stepIdx + (isCurrentPassed ? 1 : 0)) / activeDeck.challenges.length) * 100);
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Top Practice Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveDeck(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Decks
            </button>
            <div>
              <div className="text-xs font-semibold text-[#991B1B] dark:text-[#F87171]">
                {activeDeck.technology} Practice · Challenge {stepIdx + 1} of {activeDeck.challenges.length}
              </div>
              <h1 className="font-display text-lg font-bold text-black dark:text-white">
                {activeDeck.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-40 h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div className="h-full bg-[#B91C1C] transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
              +{Math.max(20, activeDeck.xpReward - hintPenalty)} XP
            </span>
          </div>
        </div>

        {/* Split Drill Layout (DataCamp Exercise Workspace) */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Instructions Panel */}
          <div className="lg:col-span-5 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Exercise {stepIdx + 1}
                </span>
                {isCurrentPassed && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B] dark:text-[#F87171]">
                    <CheckCircle2 className="w-4 h-4" />
                    Passed
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl font-bold text-black dark:text-white">
                {challenge.title}
              </h2>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {challenge.prompt}
              </p>

              <div className="p-3.5 rounded-lg bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 text-xs">
                <span className="font-semibold text-neutral-500 uppercase tracking-wide block mb-1">
                  Expected Output Contains
                </span>
                <code className="font-mono text-black dark:text-white font-semibold">
                  {challenge.expectedOutput}
                </code>
              </div>

              {showHint && (
                <div className="p-3.5 rounded-lg bg-crimson-50 dark:bg-crimson-950/40 border border-crimson-200 dark:border-crimson-800/60 text-xs text-black dark:text-white">
                  <strong className="font-semibold text-[#991B1B] dark:text-[#F87171] block mb-1">
                    Hint (-10 XP)
                  </strong>
                  {challenge.hint}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  if (!showHint) {
                    setShowHint(true);
                    setHintPenalty((p) => p + 10);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#B91C1C]" />
                Take Hint (-10 XP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCode(challenge.solutionCode);
                  setHintPenalty((p) => p + 15);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <Eye className="w-3.5 h-3.5" />
                Show Solution
              </button>
              <button
                type="button"
                onClick={() => {
                  setCode(challenge.starterCode);
                  setOutput(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Code Editor + Console */}
          <div className="lg:col-span-7 bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-[#111111] border-b border-neutral-800 flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-neutral-300">
                script.
                {activeDeck.language === 'python'
                  ? 'py'
                  : activeDeck.language === 'sql'
                  ? 'sql'
                  : activeDeck.language === 'java'
                  ? 'java'
                  : activeDeck.language === 'cpp'
                  ? 'cpp'
                  : activeDeck.language === 'html'
                  ? 'html'
                  : activeDeck.language === 'css'
                  ? 'css'
                  : 'js'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={running}
                  onClick={handleRunAndCheck}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {running ? 'Checking...' : 'Submit Answer'}
                </button>
                {isCurrentPassed && (
                  <button
                    type="button"
                    onClick={handleNextChallenge}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 text-xs font-semibold"
                  >
                    {stepIdx < activeDeck.challenges.length - 1 ? 'Next Drill' : 'Finish & Claim XP'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="h-[300px] bg-white dark:bg-[#1e1e1e]">
              <Editor
                height="100%"
                language={activeDeck.language}
                theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                value={code}
                onChange={(v) => setCode(v ?? '')}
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

            <div className="min-h-[150px] border-t border-neutral-800 bg-[#050505] p-4 font-mono text-xs text-white overflow-y-auto">
              <div className="text-neutral-400 font-semibold mb-2">Console Output</div>
              {!output ? (
                <p className="text-neutral-500">Click Submit Answer to run your code and verify the result.</p>
              ) : output.stderr ? (
                <pre className="text-[#F87171] whitespace-pre-wrap">{output.stderr}</pre>
              ) : output.sqlTables && output.sqlTables.length > 0 ? (
                <div className="space-y-2">
                  {output.sqlTables.map((t, idx) => (
                    <table key={idx} className="w-full text-left border border-neutral-800">
                      <thead>
                        <tr className="bg-neutral-900 border-b border-neutral-800">
                          {t.columns.map((c) => (
                            <th key={c} className="px-3 py-1.5 text-neutral-300">
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {t.values.map((row, ri) => (
                          <tr key={ri} className="border-b border-neutral-900">
                            {row.map((val, ci) => (
                              <td key={ci} className="px-3 py-1.5 text-white">
                                {String(val ?? 'NULL')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
                </div>
              ) : (
                <pre className="text-white whitespace-pre-wrap">{output.stdout || '(No output)'}</pre>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171] mb-2">
            tech.com Daily Practice
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Keep your skills sharp in 5 minutes a day
          </h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl">
            Run quick interactive coding sprints across Python, C++, SQL, Java, JavaScript, HTML5, and CSS3. Every completed deck awards verified XP toward your daily streak.
          </p>
        </div>

        <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#B91C1C]" />
            <span className="font-mono text-sm font-bold tabular-nums">
              {profile?.streakDays ?? 1}d streak
            </span>
          </div>
          <div className="w-px h-5 bg-neutral-200 dark:bg-neutral-800" />
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-[#B91C1C]" />
            <span className="font-mono text-sm font-bold tabular-nums">
              {(profile?.xp ?? 0).toLocaleString()} XP
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Python', 'C++', 'SQL', 'Java', 'JavaScript', 'HTML', 'CSS'].map((tech) => (
          <button
            key={tech}
            type="button"
            onClick={() => setTechFilter(tech)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              techFilter === tech
                ? 'bg-[#B91C1C] text-white'
                : 'bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#B91C1C]'
            }`}
          >
            {tech}
          </button>
        ))}
      </div>

      {/* Practice Decks Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {filteredDecks.map((deck) => {
          const isDone = completedDecks.includes(deck.id);
          return (
            <div
              key={deck.id}
              className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                    {deck.technology} · {deck.difficulty}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-neutral-600 dark:text-neutral-400">
                    {deck.durationMinutes} min · +{deck.xpReward} XP
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-black dark:text-white flex items-center gap-2">
                  {deck.title}
                  {isDone && <CheckCircle2 className="w-4 h-4 text-[#B91C1C] shrink-0" />}
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {deck.description}
                </p>
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <span className="text-xs text-neutral-500 tabular-nums">
                  {deck.challenges.length} live coding exercises
                </span>
                <button
                  type="button"
                  onClick={() => startDeck(deck)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {isDone ? 'Practice Again' : 'Start Practice'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
