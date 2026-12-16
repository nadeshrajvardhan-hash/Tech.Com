import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CourseCard } from '../components/CourseCard';

interface AssessmentQuestion {
  id: string;
  skillArea: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface SkillAssessment {
  id: string;
  title: string;
  technology: string;
  durationMinutes: number;
  description: string;
  questions: AssessmentQuestion[];
}

interface StoredAssessmentResult {
  assessmentId: string;
  score: number;
  percentile: number;
  level: 'Novice' | 'Developing' | 'Proficient' | 'Expert';
  completedAt: string;
}

const ASSESSMENTS: SkillAssessment[] = [
  {
    id: 'assess-python',
    title: 'Python Programming Skill Assessment',
    technology: 'Python',
    durationMinutes: 6,
    description: 'Benchmark your fluency in Python data structures, comprehensions, functions, and error handling.',
    questions: [
      {
        id: 'ap-1',
        skillArea: 'List Comprehensions',
        question: 'What does this expression evaluate to?',
        codeSnippet: `[x * 2 for x in range(4) if x % 2 == 1]`,
        options: ['[2, 6]', '[0, 2, 4, 6]', '[1, 3]', '[2, 4]'],
        correctIndex: 0,
        explanation: 'range(4) yields 0, 1, 2, 3. Odd values are 1 and 3; doubled they become [2, 6].',
      },
      {
        id: 'ap-2',
        skillArea: 'Dictionaries',
        question: 'Which method safely returns a fallback value if a key is missing from a dictionary?',
        options: ['dict.fetch(key, 0)', 'dict.get(key, 0)', 'dict.find(key, 0)', 'dict.lookup(key, 0)'],
        correctIndex: 1,
        explanation: 'dict.get(key, default) returns the default instead of raising a KeyError.',
      },
      {
        id: 'ap-3',
        skillArea: 'Slicing',
        question: 'What is the output of `"tech.com"[::-1]`?',
        options: ['"tech.com"', '"moc.hcet"', 'Error', '"m"'],
        correctIndex: 1,
        explanation: 'A step of -1 slices a sequence in reverse order.',
      },
      {
        id: 'ap-4',
        skillArea: 'Sets & Uniqueness',
        question: 'What is `len(set([1, 2, 2, 3, 3, 3]))`?',
        options: ['6', '3', '2', '4'],
        correctIndex: 1,
        explanation: 'A set removes duplicates, leaving {1, 2, 3} with length 3.',
      },
      {
        id: 'ap-5',
        skillArea: 'Functions & Scope',
        question: 'What does a Python function return if it has no explicit `return` statement?',
        options: ['0', 'False', 'None', '""'],
        correctIndex: 2,
        explanation: 'Functions without a return value implicitly return None.',
      },
      {
        id: 'ap-6',
        skillArea: 'Exception Handling',
        question: 'Which block always executes after a `try` / `except` block regardless of whether an error occurred?',
        options: ['always', 'finally', 'ensure', 'after'],
        correctIndex: 1,
        explanation: 'The finally block runs whether or not an exception was raised.',
      },
    ],
  },
  {
    id: 'assess-sql',
    title: 'SQL & Relational Analytics Assessment',
    technology: 'SQL',
    durationMinutes: 6,
    description: 'Measure your command of JOINs, GROUP BY/HAVING, NULL logic, and query execution order.',
    questions: [
      {
        id: 'as-1',
        skillArea: 'Filtering vs Grouping',
        question: 'Which clause filters grouped aggregate results such as `COUNT(*) > 5`?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        correctIndex: 1,
        explanation: 'WHERE filters individual rows before grouping; HAVING filters groups after GROUP BY.',
      },
      {
        id: 'as-2',
        skillArea: 'Joins',
        question: 'Which JOIN returns all rows from the left table and NULLs for unmatched right rows?',
        options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'],
        correctIndex: 1,
        explanation: 'LEFT JOIN keeps every row from the left table and fills unmatched right columns with NULL.',
      },
      {
        id: 'as-3',
        skillArea: 'NULL Handling',
        question: 'How do you correctly check for missing values in a `city` column?',
        options: ['city = NULL', 'city == NULL', 'city IS NULL', 'city EQUALS NULL'],
        correctIndex: 2,
        explanation: 'In SQL, NULL is unknown so equality (=) evaluates to unknown; use IS NULL.',
      },
      {
        id: 'as-4',
        skillArea: 'Aggregates',
        question: 'Which function returns the first non-NULL value from a list of expressions in standard SQL?',
        options: ['COALESCE', 'CONCAT', 'FIRST', 'DEFAULT'],
        correctIndex: 0,
        explanation: 'COALESCE(a, b, 0) returns the first non-NULL argument.',
      },
      {
        id: 'as-5',
        skillArea: 'Set Operations',
        question: 'What is the main difference between `UNION` and `UNION ALL`?',
        options: [
          'UNION removes duplicate rows; UNION ALL keeps all rows',
          'UNION ALL sorts rows automatically',
          'UNION works only on 1 column',
          'There is no difference',
        ],
        correctIndex: 0,
        explanation: 'UNION deduplicates combined rows; UNION ALL preserves duplicates and is faster.',
      },
      {
        id: 'as-6',
        skillArea: 'Security',
        question: 'What is the most reliable defense against SQL Injection attacks?',
        options: [
          'String concatenation with trim()',
          'Parameterized queries / prepared statements',
          'Hiding table names in JavaScript',
          'Using SELECT *',
        ],
        correctIndex: 1,
        explanation: 'Prepared statements bind user input strictly as data rather than executable SQL.',
      },
    ],
  },
  {
    id: 'assess-java',
    title: 'Java Core & OOP Skill Assessment',
    technology: 'Java',
    durationMinutes: 6,
    description: 'Assess your mastery of Java types, strings, OOP inheritance, collections, and exceptions.',
    questions: [
      {
        id: 'aj-1',
        skillArea: 'Strings',
        question: 'How should you compare the text content of two Java `String` objects `a` and `b`?',
        options: ['a == b', 'a.equals(b)', 'a === b', 'String.same(a, b)'],
        correctIndex: 1,
        explanation: '== compares object references; .equals() compares actual string characters.',
      },
      {
        id: 'aj-2',
        skillArea: 'Modifiers',
        question: 'Which keyword prevents a variable from being reassigned or a class from being extended?',
        options: ['static', 'const', 'final', 'private'],
        correctIndex: 2,
        explanation: 'final marks constants, non-overridable methods, and non-extendable classes.',
      },
      {
        id: 'aj-3',
        skillArea: 'Collections',
        question: 'Which Java collection stores unique elements in automatically sorted order?',
        options: ['ArrayList', 'HashSet', 'TreeSet', 'LinkedList'],
        correctIndex: 2,
        explanation: 'TreeSet maintains unique elements in ascending sorted order.',
      },
      {
        id: 'aj-4',
        skillArea: 'OOP & Inheritance',
        question: 'Which keyword allows a subclass to call its parent class constructor or method?',
        options: ['parent', 'base', 'super', 'extends'],
        correctIndex: 2,
        explanation: 'super() invokes the parent constructor and super.method() invokes a parent method.',
      },
      {
        id: 'aj-5',
        skillArea: 'Resource Safety',
        question: 'What does a `try-with-resources` statement guarantee?',
        options: [
          'Faster compilation',
          'Automatic closing of AutoCloseable resources like Scanner or BufferedReader',
          'Zero runtime exceptions',
          'Parallel execution',
        ],
        correctIndex: 1,
        explanation: 'try-with-resources automatically calls close() when the block exits.',
      },
      {
        id: 'aj-6',
        skillArea: 'Concurrency',
        question: 'Which method properly starts a new Java thread on a separate call stack?',
        options: ['t.run()', 't.execute()', 't.start()', 't.begin()'],
        correctIndex: 2,
        explanation: 'Calling t.start() spawns a new OS/JVM thread; t.run() only runs synchronously on the current thread.',
      },
    ],
  },
  {
    id: 'assess-ai',
    title: 'Applied AI & Data Literacy Assessment',
    technology: 'AI',
    durationMinutes: 5,
    description: 'Gauge your practical understanding of evaluation metrics, data leakage, embeddings, and prompting.',
    questions: [
      {
        id: 'ai-1',
        skillArea: 'Model Evaluation',
        question: 'Why must feature scaling or imputation parameters be fit only on the training split?',
        options: [
          'To prevent data leakage from the validation/test set',
          'To make the dataset larger',
          'Because test sets cannot contain floats',
          'To increase training loss',
        ],
        correctIndex: 0,
        explanation: 'Fitting preprocessing on validation/test data leaks future distribution info and inflates metrics.',
      },
      {
        id: 'ai-2',
        skillArea: 'Retrieval & RAG',
        question: 'Which metric commonly measures semantic closeness between two embedding vectors?',
        options: ['Cosine similarity', 'Median absolute skew', 'Standard error', 'Mode'],
        correctIndex: 0,
        explanation: 'Cosine similarity measures the angle between normalized embedding vectors.',
      },
      {
        id: 'ai-3',
        skillArea: 'Classification Metrics',
        question: 'When classes are heavily imbalanced (e.g., 1% fraud), which metric is more informative than raw accuracy?',
        options: ['Precision / Recall / F1 Score', 'Row Count', 'Mean Value', 'Byte Size'],
        correctIndex: 0,
        explanation: 'F1 balances precision and recall so minority-class performance is accurately measured.',
      },
      {
        id: 'ai-4',
        skillArea: 'Overfitting',
        question: 'A model achieves 99% training accuracy but 64% validation accuracy. What is happening?',
        options: ['Underfitting', 'Overfitting', 'Optimal generalization', 'Zero variance'],
        correctIndex: 1,
        explanation: 'A large gap between high training score and low validation score indicates overfitting.',
      },
      {
        id: 'ai-5',
        skillArea: 'Structured Outputs',
        question: 'What ensures an LLM response can be safely parsed by downstream backend services?',
        options: [
          'Longer paragraphs',
          'Schema-validated JSON output',
          'Higher temperature',
          'Removing system instructions',
        ],
        correctIndex: 1,
        explanation: 'Enforcing a JSON schema guarantees deterministic keys and types for application logic.',
      },
      {
        id: 'ai-6',
        skillArea: 'Experimentation',
        question: 'In an A/B test, what is the purpose of random user assignment to control and treatment?',
        options: [
          'Eliminating selection bias between groups',
          'Guaranteeing positive lift',
          'Reducing sample size to 10 users',
          'Skipping statistical significance',
        ],
        correctIndex: 0,
        explanation: 'Randomization balances confounding factors so observed differences reflect the treatment.',
      },
    ],
  },
];

function computeSkillLevel(pct: number): StoredAssessmentResult['level'] {
  if (pct >= 85) return 'Expert';
  if (pct >= 67) return 'Proficient';
  if (pct >= 40) return 'Developing';
  return 'Novice';
}

export function AssessmentsPage() {
  const { courses, awardPracticeXp } = useApp();
  const [active, setActive] = useState<SkillAssessment | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(360);
  const [submitted, setSubmitted] = useState(false);

  const [history, setHistory] = useState<Record<string, StoredAssessmentResult>>(() => {
    try {
      const raw = localStorage.getItem('tech_skill_assessments');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!active || submitted) return;
    if (secondsLeft <= 0) {
      finishAssessment();
      return;
    }
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, submitted, secondsLeft]);

  const startAssessment = (a: SkillAssessment) => {
    setActive(a);
    setQIdx(0);
    setAnswers({});
    setSecondsLeft(a.durationMinutes * 60);
    setSubmitted(false);
  };

  const finishAssessment = async () => {
    if (!active || submitted) return;
    setSubmitted(true);
    const correctCount = active.questions.filter(
      (q) => answers[q.id] === q.correctIndex
    ).length;
    const pct = Math.round((correctCount / active.questions.length) * 100);
    const scaledScore = Math.round(pct * 2); // DataCamp Signal-style 0..200 scale
    const level = computeSkillLevel(pct);
    const record: StoredAssessmentResult = {
      assessmentId: active.id,
      score: scaledScore,
      percentile: Math.min(99, Math.max(12, Math.round(pct * 0.96))),
      level,
      completedAt: new Date().toISOString(),
    };
    const nextHistory = { ...history, [active.id]: record };
    setHistory(nextHistory);
    try {
      localStorage.setItem('tech_skill_assessments', JSON.stringify(nextHistory));
    } catch {
      // Ignore storage error
    }
    await awardPracticeXp(75, active.durationMinutes, `${active.technology} Assessment completed`);
  };

  const recommendedForActive = useMemo(() => {
    if (!active) return [];
    const matched = courses.filter(
      (c) =>
        c.technology.toLowerCase().includes(active.technology.toLowerCase()) ||
        c.category.toLowerCase().includes(active.technology.toLowerCase())
    );
    return (matched.length > 0 ? matched : courses).slice(0, 3);
  }, [active, courses]);

  if (active && submitted) {
    const result = history[active.id];
    const correctCount = active.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="bg-white dark:bg-[#0D0D0D] border-2 border-[#B91C1C]/40 rounded-2xl p-8">
          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                Skill Assessment Report
              </p>
              <h1 className="font-display text-3xl font-bold text-black dark:text-white">
                {active.title}
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                You answered <strong className="text-black dark:text-white">{correctCount} of {active.questions.length}</strong> questions accurately and earned <strong className="font-mono text-[#991B1B] dark:text-[#F87171]">+75 XP</strong>.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startAssessment(active)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake Assessment
                </button>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold"
                >
                  All Assessments
                </button>
              </div>
            </div>

            <div className="md:col-span-5 grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 text-center">
                <div className="text-xs text-neutral-500">Skill Score</div>
                <div className="font-display text-3xl font-bold tabular-nums text-[#B91C1C] dark:text-[#F87171] mt-1">
                  {result?.score ?? 0}
                  <span className="text-sm text-neutral-500 font-normal">/200</span>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 text-center">
                <div className="text-xs text-neutral-500">Skill Level</div>
                <div className="font-display text-2xl font-bold text-black dark:text-white mt-2">
                  {result?.level ?? 'Developing'}
                </div>
              </div>
            </div>
          </div>

          {/* Question Breakdown */}
          <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
            <h2 className="font-display text-base font-bold text-black dark:text-white">
              Skill Breakdown & Explanations
            </h2>
            <div className="grid md:grid-cols-2 gap-3">
              {active.questions.map((q) => {
                const ok = answers[q.id] === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#141414]"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-black dark:text-white">{q.skillArea}</span>
                      <span
                        className={`font-semibold ${
                          ok ? 'text-black dark:text-white' : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {ok ? 'Correct' : 'Review'}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Personalized Course Recommendations */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-bold text-black dark:text-white">
            Recommended courses to level up your {active.technology} skills
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {recommendedForActive.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (active) {
    const q = active.questions[qIdx];
    const mins = Math.floor(secondsLeft / 60);
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const selected = answers[q.id];

    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
              {active.title}
            </div>
            <div className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
              Question {qIdx + 1} of {active.questions.length} · {q.skillArea}
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 font-mono text-xs font-bold tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#B91C1C]" />
            {mins}:{secs}
          </div>
        </div>

        <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full bg-[#B91C1C] transition-all"
            style={{ width: `${Math.round(((qIdx + 1) / active.questions.length) * 100)}%` }}
          />
        </div>

        <div className="bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-7 space-y-5">
          <h2 className="font-display text-xl font-bold text-black dark:text-white leading-snug">
            {q.question}
          </h2>

          {q.codeSnippet && (
            <pre className="p-4 rounded-xl bg-[#0A0A0A] text-white font-mono text-sm overflow-x-auto border border-neutral-800">
              <code>{q.codeSnippet}</code>
            </pre>
          )}

          <div className="space-y-2.5">
            {q.options.map((opt, idx) => {
              const isSelected = selected === idx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-colors ${
                    isSelected
                      ? 'border-[#B91C1C] bg-crimson-50 dark:bg-crimson-950/50 text-black dark:text-white font-semibold'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-800 dark:text-neutral-200'
                  }`}
                >
                  <span className="font-mono text-xs mr-3 text-[#991B1B] dark:text-[#F87171]">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => (qIdx > 0 ? setQIdx(qIdx - 1) : setActive(null))}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              {qIdx > 0 ? 'Previous' : 'Exit'}
            </button>

            {qIdx < active.questions.length - 1 ? (
              <button
                type="button"
                disabled={selected === undefined}
                onClick={() => setQIdx(qIdx + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold disabled:opacity-40"
              >
                Next Question
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={selected === undefined}
                onClick={finishAssessment}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold disabled:opacity-40"
              >
                Finish & See Skill Score
                <Award className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171] mb-2">
            tech.com Skill Assessments
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Benchmark your skills in under 6 minutes
          </h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl">
            Take timed technical checks across Python, SQL, Java, and Applied AI to get your Skill Score (0–200), identify knowledge gaps, and receive personalized course recommendations.
          </p>
        </div>
        <Link
          to="/certifications"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold hover:border-[#B91C1C] shrink-0"
        >
          <Award className="w-4 h-4 text-[#B91C1C]" />
          Looking for Certificates?
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {ASSESSMENTS.map((a) => {
          const prev = history[a.id];
          return (
            <div
              key={a.id}
              className="p-6 bg-white dark:bg-[#0D0D0D] border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold uppercase tracking-wider text-[#991B1B] dark:text-[#F87171]">
                    {a.technology}
                  </span>
                  <span className="font-mono text-neutral-500 tabular-nums">
                    {a.questions.length} questions · {a.durationMinutes} min
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-black dark:text-white">
                  {a.title}
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {a.description}
                </p>

                {prev && (
                  <div className="mt-4 p-3.5 rounded-lg bg-crimson-50 dark:bg-crimson-950/40 border border-crimson-200 dark:border-crimson-900/60 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-black dark:text-white">
                      <CheckCircle2 className="w-4 h-4 text-[#B91C1C]" />
                      Last Result: {prev.level}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
                      {prev.score}/200 ({prev.percentile}th pct)
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
                  <TrendingUp className="w-3.5 h-3.5 text-[#B91C1C]" />
                  +75 XP upon completion
                </span>
                <button
                  type="button"
                  onClick={() => startAssessment(a)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {prev ? 'Retake Assessment' : 'Start Assessment'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-6 rounded-xl bg-black text-white border border-[#991B1B]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Target className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
          <div>
            <div className="font-display text-base font-bold">Want hands-on coding drills instead?</div>
            <p className="text-xs text-neutral-300 mt-0.5">
              Jump into 5-minute interactive Daily Practice sprints with live Python, SQL, and Java execution.
            </p>
          </div>
        </div>
        <Link
          to="/practice"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Open Daily Practice
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
