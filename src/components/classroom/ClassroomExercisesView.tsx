import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  apiRequest,
  type ClassroomExercise,
  type NotebookLanguage,
} from '../../lib/api';
import { executeCode } from '../../lib/sandbox';
import { useApp } from '../../context/AppContext';
import type { CodingLanguage } from '../../types';

export interface ExerciseGradeResult {
  exerciseId: string;
  passed: boolean;
  score: number;
  feedback: string;
  testResults: { id: string; description: string; passed: boolean; detail: string }[];
  executionOutput?: {
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTimeMs: number;
    html?: string;
    table?: { columns: string[]; rows: (string | number | null)[][] };
  };
}

interface ClassroomExercisesViewProps {
  topicId: string;
  notebookId: string | null;
  exercises: ClassroomExercise[];
  passedExerciseIds: Set<string>;
  onExerciseEvaluated: (exercise: ClassroomExercise, result: ExerciseGradeResult) => void;
  onAskTeacherHint: (exercise: ClassroomExercise, currentCode?: string, stderr?: string) => void;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-emerald-800 dark:text-emerald-300 font-mono text-[0.86em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function ClassroomExercisesView({
  topicId,
  notebookId,
  exercises,
  passedExerciseIds,
  onExerciseEvaluated,
  onAskTeacherHint,
}: ClassroomExercisesViewProps) {
  const { theme } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);
  const [code, setCode] = useState('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [blankAnswers, setBlankAnswers] = useState<string[]>([]);
  const [orderedLines, setOrderedLines] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runPreview, setRunPreview] = useState<ExerciseGradeResult['executionOutput'] | null>(null);
  const [grade, setGrade] = useState<ExerciseGradeResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const exercise = exercises[Math.min(activeIdx, Math.max(0, exercises.length - 1))];

  useEffect(() => {
    setActiveIdx(0);
  }, [topicId]);

  useEffect(() => {
    if (!exercise) return;
    setCode(exercise.starterCode || '');
    setSelectedOption(null);
    setBlankAnswers(new Array((exercise.acceptedAnswers || []).length).fill(''));
    setOrderedLines(exercise.shuffledLines ? [...exercise.shuffledLines] : []);
    setShowHint(false);
    setShowSolution(false);
    setRunPreview(null);
    setGrade(null);
    setActionError(null);
  }, [exercise?.id]);

  if (!exercise) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-sm text-slate-400">
        No interactive exercises configured for this topic yet.
      </div>
    );
  }

  const isCodeType =
    exercise.type === 'coding' || exercise.type === 'sql' || exercise.type === 'debugging';
  const isPassed = passedExerciseIds.has(exercise.id);

  const isShowcaseExercise = exercise.id.startsWith('showcase-');

  const executeShowcaseCode = async (
    lang: NotebookLanguage,
    sourceCode: string
  ): Promise<NonNullable<ExerciseGradeResult['executionOutput']>> => {
    if (notebookId) {
      const res = await apiRequest<{ output: ExerciseGradeResult['executionOutput'] }>(
        `/api/notebooks/${notebookId}/execute`,
        {
          method: 'POST',
          body: { cellId: `ex-preview-${exercise.id}`, language: lang, code: sourceCode },
        }
      );
      if (res.output) return res.output;
    }
    const sandboxLang: CodingLanguage =
      lang === 'sql' ||
      lang === 'javascript' ||
      lang === 'java' ||
      lang === 'cpp' ||
      lang === 'html' ||
      lang === 'css'
        ? lang
        : 'python';
    const local = await executeCode(sandboxLang, sourceCode);
    return {
      stdout: local.stdout,
      stderr: local.stderr,
      html: local.html,
      exitCode: local.stderr ? 1 : 0,
      executionTimeMs: local.durationMs,
    };
  };

  const gradeShowcaseLocally = async (): Promise<ExerciseGradeResult> => {
    if (exercise.type === 'mcq') {
      const correctIdx = exercise.correctOptionIndex ?? 0;
      const passed = selectedOption === correctIdx;
      return {
        exerciseId: exercise.id,
        passed,
        score: passed ? 100 : 0,
        feedback: passed
          ? exercise.explanation || 'Spot on! You identified the core concept accurately.'
          : 'Not quite yet — review the core skills for this topic or check the hint and try again.',
        testResults: [
          {
            id: 'mcq-check',
            description: 'Select the accurate concept answer',
            passed,
            detail: passed ? 'Matches expected concept' : 'Try another option',
          },
        ],
      };
    }

    if (exercise.type === 'fill_blank') {
      const accepted = exercise.acceptedAnswers || [];
      const testResults = accepted.map((validList, idx) => {
        const ans = (blankAnswers[idx] || '').trim().toLowerCase();
        const ok = validList.some((v) => v.trim().toLowerCase() === ans);
        return {
          id: `blank-${idx + 1}`,
          description: `Blank ${idx + 1}`,
          passed: ok,
          detail: ok ? 'Matched' : 'Does not match expected answer',
        };
      });
      const passed = testResults.length > 0 && testResults.every((t) => t.passed);
      return {
        exerciseId: exercise.id,
        passed,
        score: passed ? 100 : 0,
        feedback: passed
          ? 'All blanks filled correctly!'
          : 'Check the highlighted blanks and try again.',
        testResults,
      };
    }

    if (exercise.type === 'code_order') {
      const expected = exercise.correctOrder || [];
      const passed =
        expected.length > 0 &&
        expected.length === orderedLines.length &&
        expected.every((line, idx) => line.trim() === orderedLines[idx]?.trim());
      return {
        exerciseId: exercise.id,
        passed,
        score: passed ? 100 : 0,
        feedback: passed
          ? 'Perfect line order!'
          : 'Re-check the execution sequence and adjust the lines.',
        testResults: [
          {
            id: 'order-check',
            description: 'Lines follow valid execution sequence',
            passed,
            detail: passed ? 'Exact match' : 'Sequence mismatch',
          },
        ],
      };
    }

    const lang: NotebookLanguage = exercise.language || 'python';
    const execOut = await executeShowcaseCode(lang, code);
    const hasError = Boolean(execOut.stderr && execOut.stderr.trim()) || execOut.exitCode !== 0;

    if (hasError) {
      return {
        exerciseId: exercise.id,
        passed: false,
        score: 0,
        feedback: 'Your code raised a runtime or syntax error. Fix it and submit again.',
        testResults: [
          {
            id: 'runtime-ok',
            description: 'Code executes without errors',
            passed: false,
            detail: execOut.stderr.slice(0, 160) || 'Non-zero exit code',
          },
        ],
        executionOutput: execOut,
      };
    }

    const cases = exercise.testCases || [];
    const testResults =
      cases.length > 0
        ? cases.map((tc) => {
            if (tc.expectedStdoutContains) {
              const ok = execOut.stdout
                .toLowerCase()
                .includes(tc.expectedStdoutContains.toLowerCase());
              return {
                id: tc.id,
                description: tc.description,
                passed: ok,
                detail: ok
                  ? `Found "${tc.expectedStdoutContains}" in output`
                  : `Expected output to include "${tc.expectedStdoutContains}"`,
              };
            }
            return {
              id: tc.id,
              description: tc.description,
              passed: true,
              detail: 'Executed cleanly',
            };
          })
        : [
            {
              id: 'runtime-ok',
              description: 'Code executes cleanly',
              passed: true,
              detail: 'Exit code 0',
            },
          ];

    const passedCount = testResults.filter((t) => t.passed).length;
    const passed = passedCount === testResults.length;
    const score = Math.round((passedCount / Math.max(1, testResults.length)) * 100);

    return {
      exerciseId: exercise.id,
      passed,
      score,
      feedback: passed
        ? 'All checks passed! Your code ran cleanly and produced the expected output.'
        : 'Your code ran without crashing, but the output did not match every assertion yet.',
      testResults,
      executionOutput: execOut,
    };
  };

  const handleRunOnly = async () => {
    if (!isCodeType || running) return;
    setRunning(true);
    setActionError(null);
    try {
      const lang: NotebookLanguage = exercise.language || 'python';
      if (isShowcaseExercise || notebookId) {
        const out = await executeShowcaseCode(lang, code);
        setRunPreview(out);
      } else {
        const res = await apiRequest<ExerciseGradeResult>(
          `/api/exercises/${exercise.id}/submit`,
          {
            method: 'POST',
            body: { topicId, code, language: lang },
          }
        );
        setRunPreview(res.executionOutput || null);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to execute code right now. Please try again.'
      );
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      if (isShowcaseExercise) {
        const res = await gradeShowcaseLocally();
        setGrade(res);
        if (res.executionOutput) setRunPreview(res.executionOutput);
        onExerciseEvaluated(exercise, res);
        return;
      }

      const res = await apiRequest<ExerciseGradeResult>(
        `/api/exercises/${exercise.id}/submit`,
        {
          method: 'POST',
          body: {
            topicId,
            code: isCodeType ? code : undefined,
            language: exercise.language,
            selectedOptionIndex:
              exercise.type === 'mcq' ? (selectedOption ?? -1) : undefined,
            blankAnswers: exercise.type === 'fill_blank' ? blankAnswers : undefined,
            orderedLines: exercise.type === 'code_order' ? orderedLines : undefined,
          },
        }
      );
      setGrade(res);
      if (res.executionOutput) setRunPreview(res.executionOutput);
      onExerciseEvaluated(exercise, res);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to grade your submission right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const moveLine = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedLines.length) return;
    const copy = [...orderedLines];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setOrderedLines(copy);
  };

  return (
    <div className="h-full overflow-y-auto px-6 sm:px-10 pb-8 pt-2">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Clean Minimal Stepper (Zero overflowing tabs, zero horizontal scrollbar!) */}
        {exercises.length > 1 && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {exercises.map((ex, i) => {
                const done = passedExerciseIds.has(ex.id);
                const current = i === activeIdx;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    aria-label={`Exercise ${i + 1}`}
                    onClick={() => setActiveIdx(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      current
                        ? 'w-7 bg-emerald-500'
                        : done
                        ? 'w-2.5 bg-emerald-500/50 hover:bg-emerald-500/80'
                        : 'w-2.5 bg-slate-300 dark:bg-white/15 hover:bg-slate-400 dark:hover:bg-white/30'
                    }`}
                  />
                );
              })}
              <span className="ml-1.5 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                {activeIdx + 1} / {exercises.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous exercise"
                disabled={activeIdx === 0}
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next exercise"
                disabled={activeIdx >= exercises.length - 1}
                onClick={() => setActiveIdx((i) => Math.min(exercises.length - 1, i + 1))}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Focused Exercise Prompt */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">
              {exercise.title}
            </h3>
            {isPassed && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {renderFormattedText(exercise.instructions)}
          </p>
        </div>

        {/* Coding / SQL / Debugging Editor (Only shown for code exercises) */}
        {isCodeType && (
          <div className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-[#0A0A0A] overflow-hidden shadow-sm">
            <div className="px-4 py-2 bg-[#111111] border-b border-white/[0.08] flex items-center justify-between text-xs text-neutral-400">
              <span className="font-mono uppercase tracking-wider text-[11px]">
                {exercise.language || 'python'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCode(exercise.starterCode || '');
                    setGrade(null);
                    setRunPreview(null);
                  }}
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
                {exercise.solutionCode && (
                  <button
                    type="button"
                    onClick={() => setShowSolution((s) => !s)}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    {showSolution ? 'Hide' : 'Solution'}
                  </button>
                )}
              </div>
            </div>
            <div className="h-64 w-full bg-white dark:bg-[#1e1e1e]">
              <Editor
                height="100%"
                language={exercise.language === 'sql' ? 'sql' : exercise.language || 'python'}
                theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                value={code}
                onChange={(v) => setCode(v ?? '')}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13.5,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 14, bottom: 14 },
                }}
              />
            </div>

            {showSolution && exercise.solutionCode && (
              <div className="px-4 py-3 border-t border-white/[0.08] bg-[#070707]">
                <div className="flex items-center justify-between text-[11px] text-neutral-400 mb-1.5">
                  <span>Solution</span>
                  <button
                    type="button"
                    onClick={() => setCode(exercise.solutionCode || '')}
                    className="text-[#F87171] hover:underline"
                  >
                    Apply
                  </button>
                </div>
                <pre className="text-xs font-mono text-white whitespace-pre-wrap">
                  {exercise.solutionCode}
                </pre>
              </div>
            )}

            {runPreview && (
              <div className="px-4 py-3 border-t border-white/[0.08] bg-[#050505] space-y-2">
                <div className="text-[11px] font-mono text-neutral-400">Output</div>
                {runPreview.stdout && (
                  <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap">
                    {runPreview.stdout}
                  </pre>
                )}
                {runPreview.html && (
                  <div className="rounded-lg border border-neutral-800 overflow-hidden bg-white">
                    <div className="px-3 py-1 bg-[#111111] border-b border-neutral-800 text-[10px] font-mono uppercase tracking-wider text-neutral-300">
                      Live Browser Preview
                    </div>
                    <iframe
                      title={`Exercise preview for ${exercise.id}`}
                      sandbox="allow-scripts"
                      srcDoc={runPreview.html}
                      className="w-full h-56 bg-white border-0"
                    />
                  </div>
                )}
                {runPreview.stderr && (
                  <pre className="text-xs font-mono text-rose-300 whitespace-pre-wrap">
                    {runPreview.stderr}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        {/* Multiple-Choice Question */}
        {exercise.type === 'mcq' && exercise.options && (
          <div className="space-y-2.5">
            {exercise.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedOption(idx)}
                className={`w-full p-4 rounded-xl border text-left text-sm transition-colors flex items-start gap-3 ${
                  selectedOption === idx
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/10 text-slate-900 dark:text-white font-medium'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        )}

        {/* Fill in the Blank */}
        {exercise.type === 'fill_blank' && exercise.promptTemplate && (
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] space-y-4">
            <pre className="p-4 rounded-xl bg-[#0A0A0A] text-white font-mono text-xs whitespace-pre-wrap border border-neutral-800">
              {exercise.promptTemplate}
            </pre>
            <div className="grid sm:grid-cols-2 gap-3">
              {(exercise.acceptedAnswers || []).map((_g, idx) => (
                <label key={idx} className="block space-y-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Blank {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={blankAnswers[idx] || ''}
                    onChange={(e) => {
                      const next = [...blankAnswers];
                      next[idx] = e.target.value;
                      setBlankAnswers(next);
                    }}
                    placeholder="Type answer..."
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Code Ordering */}
        {exercise.type === 'code_order' && (
          <div className="space-y-2">
            {orderedLines.map((line, idx) => (
              <div
                key={`${line}-${idx}`}
                className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-slate-400 w-5">{idx + 1}.</span>
                  <code className="font-mono text-xs text-slate-800 dark:text-emerald-300 truncate">
                    {line}
                  </code>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Move line up"
                    disabled={idx === 0}
                    onClick={() => moveLine(idx, -1)}
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move line down"
                    disabled={idx === orderedLines.length - 1}
                    onClick={() => moveLine(idx, 1)}
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Minimal Primary Action Row (Clean & Focused) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            {isCodeType && (
              <button
                type="button"
                disabled={running}
                onClick={handleRunOnly}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] disabled:opacity-40 transition-colors"
              >
                {running ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                Run
              </button>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {isCodeType ? 'Submit' : 'Check Answer'}
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            {exercise.hints.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1 hover:text-black dark:hover:text-white transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#DC2626]" />
                {showHint ? 'Hide Hint' : 'Hint'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onAskTeacherHint(exercise, isCodeType ? code : undefined, runPreview?.stderr)
              }
              className="inline-flex items-center gap-1 hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Ask Teacher
            </button>
          </div>
        </div>

        {/* Inline Execution / Grading Error Banner */}
        {actionError && (
          <div className="p-3.5 rounded-xl border border-crimson-300 dark:border-crimson-500/40 bg-crimson-50 dark:bg-crimson-950/40 text-xs text-[#7F1D1D] dark:text-white flex items-center gap-2">
            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Quiet Hint Note */}
        {showHint && exercise.hints.length > 0 && (
          <div className="p-4 rounded-xl bg-crimson-50/80 dark:bg-crimson-950/35 border border-crimson-200 dark:border-crimson-800/60 text-xs text-black dark:text-white space-y-1">
            {exercise.hints.map((h, i) => (
              <p key={i}>{h}</p>
            ))}
          </div>
        )}

        {/* Evaluation Feedback */}
        {grade && (
          <div
            className={`p-4 rounded-xl border space-y-2.5 ${
              grade.passed
                ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-500/10'
                : 'border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {grade.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-500" />
                )}
                <span
                  className={
                    grade.passed
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-rose-800 dark:text-rose-300'
                  }
                >
                  {grade.passed ? 'Correct!' : 'Not quite yet'}
                </span>
              </div>
              {grade.passed && activeIdx < exercises.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => Math.min(exercises.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300">{grade.feedback}</p>

            {grade.testResults.length > 0 && !grade.passed && (
              <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-white/10">
                {grade.testResults.map((tc) => (
                  <div key={tc.id} className="flex items-start gap-2 text-xs">
                    {tc.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-medium text-slate-900 dark:text-white">
                        {tc.description}
                      </span>
                      {tc.detail && (
                        <span className="text-slate-500 dark:text-slate-400"> — {tc.detail}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
