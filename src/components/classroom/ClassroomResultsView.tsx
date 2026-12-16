import { ArrowLeft, ArrowRight, CheckCircle2, Trophy, XCircle } from 'lucide-react';
import {
  CLASSROOM_STAGES,
  type ClassroomExercise,
  type StudentTopicMasteryRecord,
} from '../../lib/api';

interface SubmissionHistoryRow {
  id: string;
  exerciseId: string;
  exerciseType: string;
  passed: boolean;
  score: number;
  feedback: string;
  createdAt: string;
}

export interface SubtopicProgressSummary {
  id: string;
  title: string;
  pct: number;
  isActive: boolean;
}

interface ClassroomResultsViewProps {
  topicTitle: string;
  activeSubtopicLabel?: string | null;
  topicPct?: number;
  subtopicProgressItems?: SubtopicProgressSummary[];
  onSelectSubtopic?: (subtopicId: string) => void;
  completedStages: number[];
  exercises: ClassroomExercise[];
  passedExerciseIds: Set<string>;
  submissions: SubmissionHistoryRow[];
  mastery?: StudentTopicMasteryRecord | null;
  executionAttempts: number;
  hasPrevLesson: boolean;
  hasNextLesson: boolean;
  onPrevLesson: () => void;
  onNextLesson: () => void;
  onOpenExercises: () => void;
}

export function ClassroomResultsView({
  topicTitle,
  activeSubtopicLabel,
  topicPct,
  subtopicProgressItems = [],
  onSelectSubtopic,
  completedStages,
  exercises,
  passedExerciseIds,
  submissions,
  mastery,
  executionAttempts,
  hasPrevLesson,
  hasNextLesson,
  onPrevLesson,
  onNextLesson,
  onOpenExercises,
}: ClassroomResultsViewProps) {
  const stagePct = Math.round((completedStages.length / CLASSROOM_STAGES.length) * 100);
  const stageRemainingPct = Math.max(0, 100 - stagePct);
  const resolvedTopicPct = topicPct ?? stagePct;
  const topicRemainingPct = Math.max(0, 100 - resolvedTopicPct);
  const exercisePct =
    exercises.length > 0 ? Math.round((passedExerciseIds.size / exercises.length) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeSubtopicLabel
              ? `Subtopic Progress · ${activeSubtopicLabel}`
              : 'Topic Progress & Remaining'}
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {topicTitle}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {hasPrevLesson && (
            <button
              type="button"
              onClick={onPrevLesson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous Lesson
            </button>
          )}
          {hasNextLesson && (
            <button
              type="button"
              onClick={onNextLesson}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Next Lesson
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Column Quantitative Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {activeSubtopicLabel ? 'Current Subtopic' : 'Current Lesson'}
          </div>
          <div className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {stagePct}%
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
            {stageRemainingPct}% remaining ({CLASSROOM_STAGES.length - completedStages.length} stages left)
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Topic Remaining</div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {topicRemainingPct}%
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
            {resolvedTopicPct}% of this topic done
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Exercises Verified</div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {passedExerciseIds.size}/{exercises.length}
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">{exercisePct}% passed</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Mastery & Runs</div>
          <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {mastery?.masteryScore ?? 0}%
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
            {executionAttempts} code runs
          </div>
        </div>
      </div>

      {/* Per-Subtopic Breakdown for This Specific Topic */}
      {subtopicProgressItems.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Subtopics in This Topic
            </h4>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {topicRemainingPct}% remaining in topic
            </span>
          </div>
          <div className="space-y-2.5">
            {subtopicProgressItems.map((sub) => {
              const rem = Math.max(0, 100 - sub.pct);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectSubtopic?.(sub.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    sub.isActive
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {sub.title}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                      {sub.pct}% done · {rem}% left
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${sub.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Submission Audit Log */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-emerald-600" />
            Recent Exercise Submissions
          </h4>
          <button
            type="button"
            onClick={onOpenExercises}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            Go to Exercises
          </button>
        </div>

        {submissions.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">
            No graded submissions yet. Switch to the Exercises tab to complete your first coding, SQL, or concept check!
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {submissions.slice(0, 10).map((sub) => (
              <div
                key={sub.id}
                className="px-5 py-3 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {sub.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white capitalize">
                      {sub.exerciseType.replace('_', ' ')} · {sub.passed ? 'Passed' : 'Attempted'}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 truncate">
                      {sub.feedback}
                    </div>
                  </div>
                </div>
                <span className="font-mono tabular-nums font-semibold shrink-0 text-slate-700 dark:text-slate-300">
                  {sub.score}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
