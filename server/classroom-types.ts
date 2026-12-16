export type WorkspaceMode =
  | 'visual'
  | 'video'
  | 'diagram'
  | 'code_lab'
  | 'exercises'
  | 'results';

export type NotebookLanguage =
  | 'python'
  | 'sql'
  | 'javascript'
  | 'typescript'
  | 'c'
  | 'cpp'
  | 'java'
  | 'go'
  | 'r'
  | 'rust'
  | 'html'
  | 'css';

export interface RuntimeCapability {
  language: NotebookLanguage;
  label: string;
  runtimeName: string;
  available: boolean;
  persistentSession: boolean;
  version: string | null;
  note?: string;
}

export interface VisualLearningAsset {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  alt: string;
  conceptFocus: string;
  highlights: { label: string; detail: string }[];
  relatedStage?: number;
}

export interface VideoChapterCue {
  id: string;
  timestamp: string;
  durationSec: number;
  title: string;
  caption: string;
  narration: string;
  codeSnippet?: string;
  visualUrl?: string;
}

export interface VideoLearningAsset {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  videoUrl: string | null;
  posterUrl?: string;
  sourceLabel: string;
  captionsAvailable: boolean;
  chapters: VideoChapterCue[];
}

export interface DiagramNode {
  id: string;
  label: string;
  subtitle?: string;
  role: string;
  details: string;
  codeRef?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: 'primary' | 'secondary' | 'accent' | 'neutral';
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface InteractiveDiagramConfig {
  id: string;
  title: string;
  diagramType:
    | 'memory'
    | 'flowchart'
    | 'database'
    | 'architecture'
    | 'algorithm'
    | 'pipeline';
  description: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface NotebookCellOutput {
  stdout: string;
  stderr: string;
  resultValue?: string;
  table?: { columns: string[]; rows: (string | number | null)[][] };
  html?: string;
  executionTimeMs: number;
  exitCode: number;
  timestamp: string;
  executionCount: number;
  variables?: Record<string, string>;
}

export interface NotebookCell {
  id: string;
  type: 'code' | 'markdown';
  content: string;
  language?: NotebookLanguage;
  executionCount?: number | null;
  output?: NotebookCellOutput | null;
  isHighlighted?: boolean;
  title?: string;
}

export interface NotebookRecord {
  id: string;
  userId: string;
  courseId: string;
  topicId: string;
  subtopicId: string | null;
  title: string;
  language: NotebookLanguage;
  cells: NotebookCell[];
  executionHistory: {
    cellId: string;
    executionCount: number;
    status: 'ok' | 'error';
    durationMs: number;
    timestamp: string;
    preview: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface NotebookFileEntry {
  name: string;
  sizeBytes: number;
  updatedAt: string;
}

export type ClassroomExerciseType =
  | 'coding'
  | 'sql'
  | 'mcq'
  | 'fill_blank'
  | 'code_order'
  | 'debugging';

export interface CodingTestCase {
  id: string;
  description: string;
  expectedStdoutContains?: string;
  expectedRegex?: string;
  validationCode?: string;
  expectedMinRows?: number;
}

export interface ClassroomExercise {
  id: string;
  topicId: string;
  subtopicId?: string | null;
  type: ClassroomExerciseType;
  title: string;
  instructions: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  xpReward: number;
  language?: NotebookLanguage;
  starterCode?: string;
  solutionCode?: string;
  hints: string[];
  testCases?: CodingTestCase[];
  // MCQ fields
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  // Fill-in-the-blank fields
  promptTemplate?: string; // uses ___ for blanks
  acceptedAnswers?: string[][];
  // Code-ordering fields
  shuffledLines?: string[];
  correctOrder?: string[];
}

export interface TopicWorkspaceConfig {
  topicId: string;
  subtopicId: string | null;
  courseId: string;
  courseTitle: string;
  chapterTitle: string;
  topicTitle: string;
  subtopicTitle: string | null;
  preferredMode: WorkspaceMode;
  requiresCode: boolean;
  language: NotebookLanguage;
  runtimeEnvironment: string;
  requiredLibraries: string[];
  visuals: VisualLearningAsset[];
  videos: VideoLearningAsset[];
  diagram: InteractiveDiagramConfig;
  starterCells: NotebookCell[];
  exercises: ClassroomExercise[];
}

export interface LearningSessionState {
  id: string;
  userId: string;
  courseId: string;
  topicId: string;
  subtopicId: string | null;
  leftWidthPercent: number;
  leftCollapsed: boolean;
  activeWorkspaceMode: WorkspaceMode;
  currentTeachingStage: number;
  completedStages: number[];
  paused: boolean;
  languageStyle: 'standard' | 'simple_english' | 'telugu_english';
  level: 'beginner' | 'intermediate' | 'advanced';
  feed?: Array<{
    id: string;
    role: 'teacher' | 'student';
    title?: string;
    stageNumber?: number;
    mode?: string;
    content: string;
    revisionUsed?: number | null;
    groundedInOfficialCurriculum?: boolean;
    requestId?: string;
    responseTimeMs?: number;
    structuredContent?: AiTeachingStructuredContent;
    sources?: Array<{
      topicId: string;
      topicTitle: string;
      subtopicTitle?: string;
      revisionNumber: number;
      score: number;
    }>;
    recommendedReview?: string[];
    suggestedFollowUps?: string[];
    timestamp: string;
  }>;
  updatedAt: string;
}

export interface AiTeachingStructuredContent {
  stage: number | null;
  stageTitle: string;
  explanation: string;
  examples: string[];
  practicalApplication: string;
  visualReference: string;
  codeReference: string;
  knowledgeCheckQuestion: string;
  suggestedNextAction: string;
}

export type AiErrorCategory =
  | 'backend_unavailable'
  | 'provider_unavailable'
  | 'auth_expired'
  | 'invalid_request'
  | 'timeout'
  | 'rate_limited'
  | 'invalid_response'
  | 'network_error';

export interface AiTeachingTelemetryRecord {
  id: string;
  requestId: string;
  sessionId: string | null;
  userId: string;
  courseId: string | null;
  topicId: string | null;
  stageNumber: number | null;
  mode: string;
  status: 'ok' | 'error';
  responseTimeMs: number;
  errorCategory: AiErrorCategory | null;
  retryCount: number;
  createdAt: string;
}

export interface ProgressiveTeachingStageMeta {
  stage: number;
  key: string;
  label: string;
  recommendedWorkspaceMode: WorkspaceMode;
  highlightNodeIndex?: number;
}

export const PROGRESSIVE_TEACHING_STAGES: ProgressiveTeachingStageMeta[] = [
  { stage: 1, key: 'introduction', label: 'Introduction', recommendedWorkspaceMode: 'visual' },
  { stage: 2, key: 'definition', label: 'Definition', recommendedWorkspaceMode: 'visual' },
  { stage: 3, key: 'why_needed', label: 'Why This Concept Is Needed', recommendedWorkspaceMode: 'visual' },
  { stage: 4, key: 'core_fundamentals', label: 'Core Fundamentals', recommendedWorkspaceMode: 'diagram', highlightNodeIndex: 0 },
  { stage: 5, key: 'internal_working', label: 'Internal Working', recommendedWorkspaceMode: 'diagram', highlightNodeIndex: 1 },
  { stage: 6, key: 'syntax_structure', label: 'Syntax and Structure', recommendedWorkspaceMode: 'code_lab' },
  { stage: 7, key: 'step_by_step', label: 'Step-by-Step Explanation', recommendedWorkspaceMode: 'code_lab' },
  { stage: 8, key: 'practical_example', label: 'Practical Example', recommendedWorkspaceMode: 'code_lab' },
  { stage: 9, key: 'real_world', label: 'Real-World Application', recommendedWorkspaceMode: 'video' },
  { stage: 10, key: 'common_mistakes', label: 'Common Mistakes', recommendedWorkspaceMode: 'code_lab' },
  { stage: 11, key: 'relationships', label: 'Relationship with Other Concepts', recommendedWorkspaceMode: 'diagram', highlightNodeIndex: 2 },
  { stage: 12, key: 'guided_practice', label: 'Guided Practice', recommendedWorkspaceMode: 'code_lab' },
  { stage: 13, key: 'knowledge_assessment', label: 'Knowledge Assessment', recommendedWorkspaceMode: 'exercises' },
  { stage: 14, key: 'summary_mastery', label: 'Summary and Mastery Check', recommendedWorkspaceMode: 'results' },
];
