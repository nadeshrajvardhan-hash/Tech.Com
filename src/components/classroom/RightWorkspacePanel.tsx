import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ClipboardCheck,
  GitBranch,
  Image as ImageIcon,
  PanelLeftOpen,
  PlaySquare,
  Terminal,
} from 'lucide-react';
import type {
  ClassroomExercise,
  DiagramNode,
  NotebookCell,
  NotebookFileEntry,
  NotebookLanguage,
  NotebookRecord,
  RuntimeCapability,
  StudentTopicMasteryRecord,
  TopicWorkspaceConfig,
  VideoLearningAsset,
  VisualLearningAsset,
  WorkspaceMode,
} from '../../lib/api';
import { VisualLearningView } from './VisualLearningView';
import { VideoLearningView } from './VideoLearningView';
import { InteractiveDiagramView } from './InteractiveDiagramView';
import { CodeLabNotebookView } from './CodeLabNotebookView';
import {
  ClassroomExercisesView,
  type ExerciseGradeResult,
} from './ClassroomExercisesView';
import {
  ClassroomResultsView,
  type SubtopicProgressSummary,
} from './ClassroomResultsView';

interface RightWorkspacePanelProps {
  workspace: TopicWorkspaceConfig | null;
  activeMode: WorkspaceMode;
  onSelectMode: (mode: WorkspaceMode) => void;
  leftCollapsed?: boolean;
  onShowTeacher?: () => void;
  notebook: NotebookRecord | null;
  runtimes: RuntimeCapability[];
  files: NotebookFileEntry[];
  loadingNotebook: boolean;
  runningCellId: string | null;
  runningAll: boolean;
  savingNotebook: boolean;
  highlightedCellIndex: number | null;
  activeCellId: string | null;
  onSelectActiveCell: (cellId: string) => void;
  onChangeCells: (cells: NotebookCell[]) => void;
  onChangeLanguage: (lang: NotebookLanguage) => void;
  onRunCell: (cell: NotebookCell) => void;
  onRunAll: () => void;
  onStopExecution: () => void;
  onRestartRuntime: () => void;
  onSaveNotebook: () => void;
  onUploadFile: (name: string, content: string) => void;
  onDeleteFile: (name: string) => void;
  onTryCodeInLab: (code: string) => void;
  onAskTeacherAboutVisual: (visual: VisualLearningAsset) => void;
  onAskTeacherAboutVideo: (video: VideoLearningAsset, chapterTitle?: string) => void;
  onAskTeacherAboutNode: (node: DiagramNode, diagramTitle: string) => void;
  onAskTeacherExplainCode: (code: string, stderr?: string, stdout?: string) => void;
  onAskTeacherHint: (exercise: ClassroomExercise, currentCode?: string, stderr?: string) => void;
  passedExerciseIds: Set<string>;
  submissions: Array<{
    id: string;
    exerciseId: string;
    exerciseType: string;
    passed: boolean;
    score: number;
    feedback: string;
    createdAt: string;
  }>;
  onExerciseEvaluated: (exercise: ClassroomExercise, result: ExerciseGradeResult) => void;
  completedStages: number[];
  activeSubtopicLabel?: string | null;
  topicPct?: number;
  subtopicProgressItems?: SubtopicProgressSummary[];
  onSelectSubtopic?: (subtopicId: string) => void;
  mastery?: StudentTopicMasteryRecord | null;
  hasPrevLesson: boolean;
  hasNextLesson: boolean;
  onPrevLesson: () => void;
  onNextLesson: () => void;
}

const WORKSPACE_MODES: {
  id: WorkspaceMode;
  label: string;
  description: string;
  icon: typeof ImageIcon;
}[] = [
  { id: 'visual', label: 'Visual', description: 'Concept illustration', icon: ImageIcon },
  { id: 'diagram', label: 'Diagram', description: 'Interactive flow', icon: GitBranch },
  { id: 'code_lab', label: 'Code Compiler', description: 'Run & experiment with code', icon: Terminal },
  { id: 'exercises', label: 'Practice', description: 'Interactive exercises', icon: ClipboardCheck },
  { id: 'video', label: 'Video', description: 'Walkthrough clip', icon: PlaySquare },
  { id: 'results', label: 'Progress', description: 'Topic mastery & score', icon: BarChart3 },
];

export function RightWorkspacePanel({
  workspace,
  activeMode,
  onSelectMode,
  leftCollapsed,
  onShowTeacher,
  notebook,
  runtimes,
  files,
  loadingNotebook,
  runningCellId,
  runningAll,
  savingNotebook,
  highlightedCellIndex,
  activeCellId,
  onSelectActiveCell,
  onChangeCells,
  onChangeLanguage,
  onRunCell,
  onRunAll,
  onStopExecution,
  onRestartRuntime,
  onSaveNotebook,
  onUploadFile,
  onDeleteFile,
  onTryCodeInLab,
  onAskTeacherAboutVisual,
  onAskTeacherAboutVideo,
  onAskTeacherAboutNode,
  onAskTeacherExplainCode,
  onAskTeacherHint,
  passedExerciseIds,
  submissions,
  onExerciseEvaluated,
  completedStages,
  activeSubtopicLabel,
  topicPct,
  subtopicProgressItems,
  onSelectSubtopic,
  mastery,
  hasPrevLesson,
  hasNextLesson,
  onPrevLesson,
  onNextLesson,
}: RightWorkspacePanelProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const currentMeta =
    WORKSPACE_MODES.find((m) => m.id === activeMode) || WORKSPACE_MODES[0];
  const CurrentIcon = currentMeta.icon;

  return (
    <section
      aria-label="Interactive Learning Workspace"
      className="h-full flex flex-col bg-[#FAFAFA] dark:bg-[#0A0A0A] overflow-hidden relative"
    >
      {/* Clean Distraction-Free Top Bar: Context-Driven Stage (No 6-tab clutter!) */}
      <div className="h-12 px-6 sm:px-8 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {leftCollapsed && onShowTeacher && (
            <button
              type="button"
              onClick={onShowTeacher}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[#991B1B] dark:text-[#F87171] bg-crimson-50 dark:bg-crimson-500/15 hover:bg-crimson-100 dark:hover:bg-crimson-500/25 whitespace-nowrap shrink-0 transition-colors"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
              <span>AI Teacher</span>
            </button>
          )}
        </div>

        {/* Single Discreet On-Demand View Switcher (Video/Compiler stay hidden until needed!) */}
        <div className="relative shrink-0" ref={switcherRef}>
          <button
            type="button"
            onClick={() => setSwitcherOpen((o) => !o)}
            aria-expanded={switcherOpen}
            aria-label="Switch workspace view"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:bg-neutral-200/70 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
          >
            <CurrentIcon className="w-3.5 h-3.5" />
            <span>{currentMeta.label}</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {switcherOpen && (
            <div className="absolute right-0 mt-1.5 w-56 rounded-xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-1.5 z-40">
              <div className="px-2.5 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                Switch view when needed
              </div>
              {WORKSPACE_MODES.map((mode) => {
                const Icon = mode.icon;
                const active = activeMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      onSelectMode(mode.id);
                      setSwitcherOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                      active
                        ? 'bg-crimson-50 dark:bg-crimson-500/20 text-[#991B1B] dark:text-[#F87171]'
                        : 'text-black dark:text-white hover:bg-neutral-100 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-tight">{mode.label}</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                        {mode.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Workspace Viewport (AI Teacher automatically switches modes when needed!) */}
      <div className="flex-1 min-h-0 overflow-hidden relative">
        {!workspace ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            Loading workspace...
          </div>
        ) : (
          <>
            {activeMode === 'visual' && (
              <VisualLearningView
                visuals={workspace.visuals}
                onAskTeacherAboutVisual={onAskTeacherAboutVisual}
                onOpenCodeLab={() => onSelectMode('code_lab')}
              />
            )}

            {activeMode === 'video' && (
              <VideoLearningView
                videos={workspace.videos}
                onAskTeacherAboutVideo={onAskTeacherAboutVideo}
                onTryCodeInLab={onTryCodeInLab}
              />
            )}

            {activeMode === 'diagram' && (
              <InteractiveDiagramView
                diagram={workspace.diagram}
                onAskTeacherAboutNode={onAskTeacherAboutNode}
                onTryCodeInLab={onTryCodeInLab}
              />
            )}

            {activeMode === 'code_lab' && (
              <CodeLabNotebookView
                notebook={notebook}
                runtimes={runtimes}
                files={files}
                loadingNotebook={loadingNotebook}
                runningCellId={runningCellId}
                runningAll={runningAll}
                saving={savingNotebook}
                highlightedCellIndex={highlightedCellIndex}
                activeCellId={activeCellId}
                onSelectActiveCell={onSelectActiveCell}
                onChangeCells={onChangeCells}
                onChangeLanguage={onChangeLanguage}
                onRunCell={onRunCell}
                onRunAll={onRunAll}
                onStopExecution={onStopExecution}
                onRestartRuntime={onRestartRuntime}
                onSaveNotebook={onSaveNotebook}
                onUploadFile={onUploadFile}
                onDeleteFile={onDeleteFile}
                onAskTeacherExplainCode={onAskTeacherExplainCode}
              />
            )}

            {activeMode === 'exercises' && (
              <ClassroomExercisesView
                topicId={workspace.topicId}
                notebookId={notebook?.id || null}
                exercises={workspace.exercises}
                passedExerciseIds={passedExerciseIds}
                onExerciseEvaluated={onExerciseEvaluated}
                onAskTeacherHint={onAskTeacherHint}
              />
            )}

            {activeMode === 'results' && (
              <ClassroomResultsView
                topicTitle={workspace.topicTitle}
                activeSubtopicLabel={activeSubtopicLabel}
                topicPct={topicPct}
                subtopicProgressItems={subtopicProgressItems}
                onSelectSubtopic={onSelectSubtopic}
                completedStages={completedStages}
                exercises={workspace.exercises}
                passedExerciseIds={passedExerciseIds}
                submissions={submissions}
                mastery={mastery}
                executionAttempts={notebook?.executionHistory.length || 0}
                hasPrevLesson={hasPrevLesson}
                hasNextLesson={hasNextLesson}
                onPrevLesson={onPrevLesson}
                onNextLesson={onNextLesson}
                onOpenExercises={() => onSelectMode('exercises')}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
