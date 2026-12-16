import type { CodingLanguage } from '../types';

export interface SkillDocSection {
  heading: string;
  summary: string;
  keyPoints: string[];
  codeLanguage?: CodingLanguage;
  codeSnippet?: string;
}

export interface SkillDocItem {
  id: string;
  slug: string;
  skill: string;
  title: string;
  summary: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  readMinutes: number;
  compilerLanguage?: CodingLanguage;
  relatedCourseSlug: string;
  referenceRoute?: string;
  sections: SkillDocSection[];
}

export const SKILL_DOCS: SkillDocItem[] = [
  {
    id: 'doc-python',
    slug: 'python-core-and-scientific-docs',
    skill: 'Python',
    title: 'Python 3 Core & Scientific Libraries Documentation',
    summary:
      'Complete quick-reference for Python data structures, comprehensions, functions, file handling, and built-in scientific packages (NumPy, Pandas, SciPy, Scikit-Learn, Matplotlib).',
    level: 'Beginner',
    readMinutes: 8,
    compilerLanguage: 'python',
    relatedCourseSlug: 'python-programming-masterclass',
    referenceRoute: '/python-reference',
    sections: [
      {
        heading: 'Collections, Comprehensions & Functions',
        summary:
          'Use list and dictionary comprehensions to filter and transform sequences without verbose loops, and type annotations for clear interfaces.',
        keyPoints: [
          'Lists (`[]`) keep ordered, mutable sequences; Sets (`set()`) provide O(1) uniqueness.',
          'Dictionaries (`{k: v}`) pair keys to values with `.get(key, default)` for safe lookups.',
          'F-strings (`f"{val:.2f}"`) format metrics cleanly inside strings.',
        ],
        codeLanguage: 'python',
        codeSnippet: `orders = [
  {"region": "East", "amount": 240},
  {"region": "West", "amount": 180},
  {"region": "East", "amount": 320},
]

east_totals = sum(o["amount"] for o in orders if o["region"] == "East")
by_region = {}
for o in orders:
    by_region[o["region"]] = by_region.get(o["region"], 0) + o["amount"]

print("East total:", east_totals)
print("Summary:", by_region)`,
      },
      {
        heading: 'Built-in Scientific Stack (NumPy & Pandas)',
        summary:
          'Run vectorized numeric operations, summary statistics, and tabular groupbys directly in the Universal Compiler with zero manual setup.',
        keyPoints: [
          '`numpy` arrays execute vectorized math without slow Python element loops.',
          '`pandas.DataFrame` handles filtering, `.groupby()`, `.agg()`, and missing-value cleanup.',
          '`statistics` and `math` are available immediately in stdlib.',
        ],
        codeLanguage: 'python',
        codeSnippet: `import numpy as np
import pandas as pd

df = pd.DataFrame({
    "team": ["Core", "AI", "Core", "Data"],
    "score": [88, 94, 91, 86],
})
print("Mean score:", round(float(np.mean(df["score"])), 2))
print(df.groupby("team")["score"].mean())`,
      },
    ],
  },
  {
    id: 'doc-sql',
    slug: 'sql-queries-joins-windows-docs',
    skill: 'SQL',
    title: 'SQL Queries, JOINs, CTEs & Window Functions Documentation',
    summary:
      'Essential syntax for querying relational tables, joining foreign keys, filtering grouped aggregates with HAVING, and ranking rows with window functions.',
    level: 'Beginner',
    readMinutes: 9,
    compilerLanguage: 'sql',
    relatedCourseSlug: 'sql-programming-masterclass',
    sections: [
      {
        heading: 'Logical Query Execution Order',
        summary:
          'SQL writes SELECT first, but executes in a strict pipeline: FROM / JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT.',
        keyPoints: [
          '`WHERE` filters individual rows before grouping; `HAVING` filters groups after `GROUP BY`.',
          '`INNER JOIN` returns matching rows across tables; `LEFT JOIN` preserves unmatched left rows.',
          'Always qualify column names with table aliases when joining multiple tables.',
        ],
        codeLanguage: 'sql',
        codeSnippet: `-- Built-in starter tables (employees, customers, products, orders) are ready in Universal Compiler
SELECT department,
       COUNT(*) AS headcount,
       ROUND(AVG(salary), 0) AS avg_salary
FROM employees
GROUP BY department
HAVING COUNT(*) >= 1
ORDER BY avg_salary DESC;`,
      },
      {
        heading: 'CTEs & Window Functions',
        summary:
          'Break complex queries into readable Common Table Expressions (`WITH`) and compute rankings or running totals without collapsing rows.',
        keyPoints: [
          '`ROW_NUMBER()` assigns unique sequential numbers; `DENSE_RANK()` handles ties cleanly.',
          '`OVER (PARTITION BY ... ORDER BY ...)` defines the window frame per group.',
        ],
        codeLanguage: 'sql',
        codeSnippet: `WITH ranked_staff AS (
  SELECT name, department, salary,
         DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dept_rank
  FROM employees
)
SELECT name, department, salary, dept_rank
FROM ranked_staff
WHERE dept_rank <= 2;`,
      },
    ],
  },
  {
    id: 'doc-cpp',
    slug: 'cpp17-stl-memory-systems-docs',
    skill: 'C++',
    title: 'C++17 Systems Programming, Memory & STL Documentation',
    summary:
      'Reference guide for references vs pointers, RAII smart pointers, STL containers (`vector`, `unordered_map`, `set`), and `<algorithm>` utilities.',
    level: 'Intermediate',
    readMinutes: 10,
    compilerLanguage: 'cpp',
    relatedCourseSlug: 'cpp-programming-masterclass',
    sections: [
      {
        heading: 'Containers & `<algorithm>`',
        summary:
          'Prefer `std::vector` by default for contiguous cache-friendly storage and combine it with standard algorithms like `std::sort` and `std::accumulate`.',
        keyPoints: [
          'Pass large objects by `const T&` to avoid unnecessary copies.',
          'Use `std::unordered_map` for average O(1) key lookups and `std::map` when sorted keys matter.',
          'Range-based `for (const auto& item : vec)` keeps iteration clean and safe.',
        ],
        codeLanguage: 'cpp',
        codeSnippet: `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
  vector<int> latencies = {42, 18, 95, 31, 64};
  sort(latencies.begin(), latencies.end());
  double avg = accumulate(latencies.begin(), latencies.end(), 0.0) / latencies.size();
  cout << "Min: " << latencies.front() << " | Max: " << latencies.back() << " | Avg: " << avg << "\\n";
  return 0;
}`,
      },
      {
        heading: 'RAII & Smart Pointers',
        summary:
          'Bind resource lifetimes to stack-allocated objects so memory, files, and locks clean up automatically when scopes exit.',
        keyPoints: [
          'Use `std::unique_ptr` for single ownership and `std::make_unique<T>(...)` instead of raw `new`.',
          'Use `std::shared_ptr` only when shared lifetime across multiple owners is strictly required.',
        ],
      },
    ],
  },
  {
    id: 'doc-java',
    slug: 'java-jdk17-oop-collections-docs',
    skill: 'Java',
    title: 'Java (JDK 17+) OOP, Collections & Streams Documentation',
    summary:
      'Core Java architecture reference covering strong static types, interfaces, collections (`ArrayList`, `HashMap`, `TreeMap`), and functional Streams.',
    level: 'Beginner',
    readMinutes: 9,
    compilerLanguage: 'java',
    relatedCourseSlug: 'java-programming-masterclass',
    sections: [
      {
        heading: 'Collections Framework & Generics',
        summary:
          'Program to interfaces (`List`, `Map`, `Set`) and pick concrete implementations (`ArrayList`, `HashMap`, `HashSet`) based on lookup and ordering needs.',
        keyPoints: [
          'Use `List<T>` (`ArrayList`) for indexed lists and `Map<K, V>` (`HashMap`) for key-value lookups.',
          'Prefer `.equals()` over `==` when comparing String or object contents.',
          'Use `try-with-resources` so streams and database connections close cleanly.',
        ],
        codeLanguage: 'java',
        codeSnippet: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    List<Integer> scores = Arrays.asList(78, 92, 85, 96);
    int total = 0;
    for (int s : scores) total += s;
    Map<String, Double> summary = new HashMap<>();
    summary.put("average", (double) total / scores.size());
    System.out.println("Scores: " + scores + " | Avg: " + summary.get("average"));
  }
}`,
      },
    ],
  },
  {
    id: 'doc-html',
    slug: 'html5-semantic-accessibility-docs',
    skill: 'HTML',
    title: 'HTML5 Semantic Structure & Accessibility Documentation',
    summary:
      'Build clean, accessible web documents with semantic landmarks, structured forms, validation attributes, and ARIA best practices.',
    level: 'Beginner',
    readMinutes: 6,
    compilerLanguage: 'html',
    relatedCourseSlug: 'html-mastery-course',
    sections: [
      {
        heading: 'Semantic Landmarks & Accessible Forms',
        summary:
          'Semantic elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) clarify page hierarchy for browsers, SEO, and screen readers.',
        keyPoints: [
          'Every form `<input>` should pair with a matching `<label for="...">` attribute.',
          'Keep heading levels sequential (`<h1>` -> `<h2>` -> `<h3>`) without skipping hierarchy.',
          'Always provide descriptive `alt` text on meaningful `<img>` elements.',
        ],
        codeLanguage: 'html',
        codeSnippet: `<!DOCTYPE html>
<html lang="en">
<body style="font-family: system-ui; padding: 20px;">
  <main>
    <article>
      <h1>Semantic Course Card</h1>
      <p>Accessible landmarks help assistive technology navigate directly to main content.</p>
      <form onsubmit="return false;">
        <label for="goal">Study Goal: </label>
        <input id="goal" type="text" value="Master HTML5" required />
      </form>
    </article>
  </main>
</body>
</html>`,
      },
    ],
  },
  {
    id: 'doc-css',
    slug: 'css3-flexbox-grid-variables-docs',
    skill: 'CSS',
    title: 'CSS3 Flexbox, Grid, Specificity & Variables Documentation',
    summary:
      'Visual layout guide covering CSS custom properties, box-sizing, Flexbox 1D alignment, CSS Grid 2D tracks, and responsive breakpoints.',
    level: 'Beginner',
    readMinutes: 7,
    compilerLanguage: 'css',
    relatedCourseSlug: 'css-mastery-course',
    sections: [
      {
        heading: 'Flexbox vs CSS Grid & Design Tokens',
        summary:
          'Use Flexbox (`display: flex`) for one-dimensional rows/columns of controls, and CSS Grid (`display: grid`) for structured multi-column card layouts.',
        keyPoints: [
          'Apply `box-sizing: border-box` so padding and borders never break declared element widths.',
          'Use CSS variables (`--accent: #b91c1c;`) inside `:root` to keep themes consistent.',
          'Use `repeat(auto-fit, minmax(220px, 1fr))` for responsive grids without extra media queries.',
        ],
        codeLanguage: 'css',
        codeSnippet: `.grid-demo {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.card {
  padding: 14px;
  border: 1px solid #b91c1c;
  border-radius: 10px;
  background: #fff5f5;
  color: #111827;
}`,
      },
    ],
  },
  {
    id: 'doc-js',
    slug: 'javascript-es2024-async-arrays-docs',
    skill: 'JavaScript',
    title: 'JavaScript (ES2024+) Array Pipelines & Async Documentation',
    summary:
      'Modern JS patterns for immutable array transforms, destructuring, Promises/async-await, Map/Set collections, and safe JSON parsing.',
    level: 'Beginner',
    readMinutes: 7,
    compilerLanguage: 'javascript',
    relatedCourseSlug: 'cse-fullstack-web',
    sections: [
      {
        heading: 'Immutable Array Transforms & Async Workflows',
        summary:
          'Chain `.filter()`, `.map()`, and `.reduce()` to process API datasets without mutating original arrays, and wrap `await fetch()` calls in `try/catch`.',
        keyPoints: [
          'Use `const` by default and `let` only when reassignment is needed.',
          'Check `response.ok` after `fetch()` before parsing `await response.json()`.',
          'Use `Set` to deduplicate arrays in one line: `[...new Set(items)]`.',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `const sessions = [
  { topic: "Python", mins: 25, completed: true },
  { topic: "SQL", mins: 15, completed: false },
  { topic: "C++", mins: 30, completed: true },
];

const totalCompletedMins = sessions
  .filter((s) => s.completed)
  .reduce((sum, s) => sum + s.mins, 0);

console.log("Completed minutes:", totalCompletedMins);`,
      },
    ],
  },
  {
    id: 'doc-ai',
    slug: 'ai-engineering-rag-agents-docs',
    skill: 'AI & Agents',
    title: 'AI Engineering, RAG Grounding & Agentic Workflows Documentation',
    summary:
      'Practical engineering guide to embeddings, cosine similarity, grounded RAG retrieval, structured tool calling, and automated LLM evaluation.',
    level: 'Intermediate',
    readMinutes: 10,
    compilerLanguage: 'python',
    relatedCourseSlug: 'aiml-generative-ai-llms',
    sections: [
      {
        heading: 'Retrieval-Augmented Generation & Vector Similarity',
        summary:
          'Ground model outputs in verified source documents by splitting content into semantic chunks, scoring cosine similarity, and passing top-K matches cleanly.',
        keyPoints: [
          'Chunk by semantic headings or topic boundaries rather than fixed character slices.',
          'Separate untrusted user text from system instructions to defend against prompt injection.',
          'Validate LLM JSON outputs with strict schemas before passing them to downstream code.',
        ],
        codeLanguage: 'python',
        codeSnippet: `import math

def cosine_similarity(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x*x for x in a)) * math.sqrt(sum(y*y for y in b)))

query = [0.8, 0.5, 0.2]
docs = {"RAG Grounding": [0.82, 0.48, 0.18], "CSS Grid": [0.1, 0.2, 0.95]}
for title, vec in docs.items():
    print(f"{title}: {cosine_similarity(query, vec):.3f}")`,
      },
    ],
  },
  {
    id: 'doc-ds-ml',
    slug: 'data-science-machine-learning-docs',
    skill: 'Data Science & ML',
    title: 'Data Science, Statistics & Machine Learning Documentation',
    summary:
      'End-to-end ML checklist covering train/validation splits, data leakage prevention, regression/classification, and Precision/Recall/F1 metrics.',
    level: 'Intermediate',
    readMinutes: 9,
    compilerLanguage: 'python',
    relatedCourseSlug: 'aiml-machine-learning',
    sections: [
      {
        heading: 'Validation & Imbalanced Evaluation Metrics',
        summary:
          'Fit scalers, encoders, and imputers strictly on training folds before evaluating on validation/test splits to eliminate subtle data leakage.',
        keyPoints: [
          'Use stratified K-fold cross-validation when class labels are imbalanced.',
          'Track Precision, Recall, F1, and PR-AUC rather than raw accuracy on rare-event datasets.',
          'Inspect residuals and confusion matrices to diagnose bias vs variance.',
        ],
        codeLanguage: 'python',
        codeSnippet: `from sklearn.metrics import precision_score, recall_score, f1_score

y_true = [1, 0, 1, 1, 0, 0, 1, 0]
y_pred = [1, 0, 1, 0, 0, 1, 1, 0]

print("Precision:", round(precision_score(y_true, y_pred), 3))
print("Recall:", round(recall_score(y_true, y_pred), 3))
print("F1:", round(f1_score(y_true, y_pred), 3))`,
      },
    ],
  },
  {
    id: 'doc-dsa',
    slug: 'data-structures-algorithms-docs',
    skill: 'Algorithms',
    title: 'Data Structures & Algorithms (DSA) Reference Documentation',
    summary:
      'Time/space complexity cheatsheet and implementation patterns for hash maps, two-pointers, binary search, BFS/DFS graph traversal, and dynamic programming.',
    level: 'Intermediate',
    readMinutes: 9,
    compilerLanguage: 'python',
    relatedCourseSlug: 'cse-dsa-algorithms',
    sections: [
      {
        heading: 'Big-O Complexity & Common Patterns',
        summary:
          'Recognize problem structure early: hash sets for O(1) membership, two-pointers for sorted arrays, BFS for unweighted shortest paths, and DP for overlapping subproblems.',
        keyPoints: [
          'Array/Hash lookup: O(1) | Binary search: O(log n) | Efficient sort: O(n log n).',
          'Use `collections.deque` for O(1) queue pops in Breadth-First Search (never `list.pop(0)`).',
          'Memoize recursive subproblems cleanly with `@functools.lru_cache`.',
        ],
        codeLanguage: 'python',
        codeSnippet: `def two_sum(nums, target):
    seen = {}
    for idx, val in enumerate(nums):
        need = target - val
        if need in seen:
            return [seen[need], idx]
        seen[val] = idx
    return []

print("Indices:", two_sum([2, 7, 11, 15], 9))`,
      },
    ],
  },
  {
    id: 'doc-cloud-devops',
    slug: 'cloud-linux-devops-cicd-docs',
    skill: 'Cloud & DevOps',
    title: 'Cloud, Linux & DevOps CI/CD Documentation',
    summary:
      'Essential workflows for Linux file permissions, Docker container hygiene, GitHub Actions CI/CD, and managing environment secrets securely.',
    level: 'Intermediate',
    readMinutes: 8,
    relatedCourseSlug: 'csa-cloud-devops',
    sections: [
      {
        heading: 'Environment Secrets, Containers & CI/CD',
        summary:
          'Keep API credentials strictly out of version control and client bundles, build reproducible multi-stage containers, and automate lint + tests on every pull request.',
        keyPoints: [
          'Store secrets in `.env` (gitignored) or cloud secret managers; keep `.env.example` secret-free.',
          'Run `npm run lint` and `npm run build` as mandatory CI gates before deployment.',
          'Use least-privilege roles and read-only container layers in production.',
        ],
      },
    ],
  },
];

export const SKILL_DOC_CATEGORIES = Array.from(
  new Set(SKILL_DOCS.map((d) => d.skill))
);
