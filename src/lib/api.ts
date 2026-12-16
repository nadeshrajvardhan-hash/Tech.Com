import { auth } from './firebase';
import type {
  ContentBlock,
  ContentStatus,
  CurriculumChapter,
  CurriculumCourse,
  CurriculumSubtopic,
  CurriculumTopic,
  DifficultyLevel,
  KnowledgeSyncJob,
  LanguageStyle,
  StudentTopicMasteryRecord,
  SubtopicCodeExample,
  SubtopicExercise,
  SyncStatus,
  TeachingMode,
  AdminAuditLog,
} from '../../server/types';
import type {
  AiErrorCategory,
  AiTeachingStructuredContent,
  AiTeachingTelemetryRecord,
  ClassroomExercise,
  ClassroomExerciseType,
  DiagramEdge,
  DiagramNode,
  InteractiveDiagramConfig,
  LearningSessionState,
  NotebookCell,
  NotebookCellOutput,
  NotebookFileEntry,
  NotebookLanguage,
  NotebookRecord,
  RuntimeCapability,
  TopicWorkspaceConfig,
  VideoChapterCue,
  VideoLearningAsset,
  VisualLearningAsset,
  WorkspaceMode,
} from '../../server/classroom-types';

export type {
  AiErrorCategory,
  AiTeachingStructuredContent,
  AiTeachingTelemetryRecord,
  ContentBlock,
  ContentStatus,
  CurriculumChapter,
  CurriculumCourse,
  CurriculumSubtopic,
  CurriculumTopic,
  DifficultyLevel,
  KnowledgeSyncJob,
  LanguageStyle,
  StudentTopicMasteryRecord,
  SubtopicCodeExample,
  SubtopicExercise,
  SyncStatus,
  TeachingMode,
  AdminAuditLog,
  ClassroomExercise,
  ClassroomExerciseType,
  DiagramEdge,
  DiagramNode,
  InteractiveDiagramConfig,
  LearningSessionState,
  NotebookCell,
  NotebookCellOutput,
  NotebookFileEntry,
  NotebookLanguage,
  NotebookRecord,
  RuntimeCapability,
  TopicWorkspaceConfig,
  VideoChapterCue,
  VideoLearningAsset,
  VisualLearningAsset,
  WorkspaceMode,
};

export interface ClassroomStageDef {
  stage: number;
  key: string;
  label: string;
  recommendedWorkspaceMode: WorkspaceMode;
}

export const CLASSROOM_STAGES: ClassroomStageDef[] = [
  { stage: 1, key: 'introduction', label: 'Introduction', recommendedWorkspaceMode: 'visual' },
  { stage: 2, key: 'definition', label: 'Definition', recommendedWorkspaceMode: 'visual' },
  { stage: 3, key: 'why_needed', label: 'Why This Concept Is Needed', recommendedWorkspaceMode: 'visual' },
  { stage: 4, key: 'core_fundamentals', label: 'Core Fundamentals', recommendedWorkspaceMode: 'diagram' },
  { stage: 5, key: 'internal_working', label: 'Internal Working', recommendedWorkspaceMode: 'diagram' },
  { stage: 6, key: 'syntax_structure', label: 'Syntax and Structure', recommendedWorkspaceMode: 'code_lab' },
  { stage: 7, key: 'step_by_step', label: 'Step-by-Step Explanation', recommendedWorkspaceMode: 'code_lab' },
  { stage: 8, key: 'practical_example', label: 'Practical Example', recommendedWorkspaceMode: 'code_lab' },
  { stage: 9, key: 'real_world', label: 'Real-World Application', recommendedWorkspaceMode: 'video' },
  { stage: 10, key: 'common_mistakes', label: 'Common Mistakes', recommendedWorkspaceMode: 'code_lab' },
  { stage: 11, key: 'relationships', label: 'Relationship with Other Concepts', recommendedWorkspaceMode: 'diagram' },
  { stage: 12, key: 'guided_practice', label: 'Guided Practice', recommendedWorkspaceMode: 'code_lab' },
  { stage: 13, key: 'knowledge_assessment', label: 'Knowledge Assessment', recommendedWorkspaceMode: 'exercises' },
  { stage: 14, key: 'summary_mastery', label: 'Summary and Mastery Check', recommendedWorkspaceMode: 'results' },
];

export interface KnowledgeStatusSummary {
  totalCourses: number;
  totalChapters: number;
  totalTopics: number;
  totalSubtopics: number;
  activeKnowledgeChunks: number;
  publishedTopics: number;
  draftTopics: number;
  archivedTopics: number;
  indexedTopics: number;
  pendingTopics: number;
  processingTopics: number;
  failedTopics: number;
  outdatedTopics: number;
  pendingJobs: number;
  processingJobs: number;
  failedJobs: number;
  completedJobs: number;
  lastSynchronization: string | null;
  currentStatus: 'healthy' | 'processing' | 'pending' | 'degraded';
}

export interface KnowledgeTopicRow {
  id: string;
  title: string;
  status: ContentStatus;
  syncStatus: SyncStatus;
  currentRevisionNumber: number;
  syncedRevisionNumber: number;
  lastSyncedAt: string | null;
  courseId: string;
  courseTitle: string;
  chapterId: string;
  chapterTitle: string;
  activeChunks: number;
}

export type TutorialApiKey = 'python' | 'java' | 'sql' | 'cpp' | 'html' | 'css' | 'general';

export function resolveClientTutorialKey(hints: {
  courseId?: string;
  courseSlug?: string;
  courseTitle?: string;
  topicId?: string;
}): TutorialApiKey {
  const combined = [
    hints.courseId || '',
    hints.courseSlug || '',
    hints.topicId || '',
    hints.courseTitle || '',
  ]
    .join(' ')
    .toLowerCase();

  if (/(?:^|[^a-z0-9_])c\+\+(?=$|[^a-z0-9_])|\bcpp\b|cpp-masterclass|cpp-programming|\bcppg[-_]/i.test(combined)) {
    return 'cpp';
  }
  if (/\bhtml5?\b|html-masterclass|html-mastery|\bhtmg[-_]/i.test(combined)) return 'html';
  if (/\bcss3?\b|css-masterclass|css-mastery|\bcssg[-_]/i.test(combined)) return 'css';
  if (/\bjava\b|java-masterclass|\bjvg[-_]/i.test(combined)) return 'java';
  if (/\bsql\b|sql-masterclass|\bsqg[-_]/i.test(combined)) return 'sql';
  if (/\bpython\b|python-masterclass|\bpy[-_]/i.test(combined)) return 'python';
  return 'general';
}

export function getTutorialApiPrefix(hints: {
  courseId?: string;
  courseSlug?: string;
  courseTitle?: string;
  topicId?: string;
}): string {
  const key = resolveClientTutorialKey(hints);
  if (
    key === 'python' ||
    key === 'java' ||
    key === 'sql' ||
    key === 'cpp' ||
    key === 'html' ||
    key === 'css'
  ) {
    return `/api/tutorials/${key}`;
  }
  return '/api/ai';
}

export interface TeachResponse {
  requestId?: string;
  tutorialApi?: TutorialApiKey;
  responseTimeMs?: number;
  reply: string;
  mode: TeachingMode;
  languageStyle: LanguageStyle;
  groundedInOfficialCurriculum: boolean;
  cached: boolean;
  revisionUsed: number | null;
  teachingStage?: number | null;
  stageTitle?: string;
  structuredContent?: AiTeachingStructuredContent;
  sources: {
    topicId: string;
    topicTitle: string;
    subtopicTitle?: string;
    revisionNumber: number;
    score: number;
  }[];
  prerequisites: string[];
  recommendedReview: string[];
  suggestedFollowUps: string[];
  stageMeta?: {
    stage: number;
    totalStages: number;
    label: string;
    hasNext: boolean;
  };
  workspaceSync?: {
    recommendedMode: WorkspaceMode;
    highlightCellIndex?: number;
    highlightNodeIndex?: number;
  };
}

export interface AiDiagnosticsResponse {
  checks: {
    providerConfigured: boolean;
    backendReachable: boolean;
    databasePersistence: boolean;
    knowledgeRetrieval: boolean;
    teachingEndpointWorking: boolean;
    modelResponseValid: boolean;
  };
  metrics: {
    activeKnowledgeChunks: number;
    indexedTopics: number;
    publishedTopics: number;
    sampleRetrievalChunks: number;
    recentSuccesses: number;
    recentErrors: number;
    avgLatencyMs: number;
  };
  liveProbe: {
    ran: boolean;
    ok: boolean;
    requestId?: string;
    responseTimeMs?: number;
    errorCategory?: string | null;
    message?: string;
  };
  telemetry: AiTeachingTelemetryRecord[];
}

export class ApiError extends Error {
  status: number;
  errorCategory?: AiErrorCategory;
  requestId?: string;
  retryable: boolean;

  constructor(
    status: number,
    message: string,
    meta?: { errorCategory?: AiErrorCategory; requestId?: string; retryable?: boolean }
  ) {
    super(message);
    this.status = status;
    this.errorCategory = meta?.errorCategory;
    this.requestId = meta?.requestId;
    this.retryable = meta?.retryable ?? status >= 500;
  }
}

function getGuestWorkspaceId(): string {
  try {
    const key = 'kestrel_guest_workspace_id';
    let id = window.sessionStorage.getItem(key);
    if (!id) {
      id = `w_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      window.sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'w_browser';
  }
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-kestrel-guest-id': getGuestWorkspaceId(),
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // continue unauthenticated if token refresh fails
    }
  }
  return headers;
}

export async function apiRequest<T>(
  url: string,
  options: { method?: string; body?: unknown; timeoutMs?: number } = {}
): Promise<T> {
  const headers = await getAuthHeaders();
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const payload = data as {
        error?: string;
        errorCategory?: AiErrorCategory;
        requestId?: string;
        retryable?: boolean;
      };
      const defaultCategory: AiErrorCategory =
        resp.status === 401 || resp.status === 403
          ? 'auth_expired'
          : resp.status === 429
          ? 'rate_limited'
          : resp.status === 400
          ? 'invalid_request'
          : resp.status === 504
          ? 'timeout'
          : 'backend_unavailable';
      throw new ApiError(
        resp.status,
        payload.error || `Request failed (${resp.status})`,
        {
          errorCategory: payload.errorCategory || defaultCategory,
          requestId: payload.requestId,
          retryable: payload.retryable ?? resp.status >= 500,
        }
      );
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        504,
        'The request timed out before the server responded. Your stage and notebook are preserved — click Retry.',
        { errorCategory: 'timeout', retryable: true }
      );
    }
    throw new ApiError(
      0,
      'Network interruption while contacting the teaching server. Your progress is safe — click Retry.',
      { errorCategory: 'network_error', retryable: true }
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export const TEACHING_MODES: {
  id: TeachingMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'teach_me',
    label: 'Teach Me',
    shortLabel: 'Teach Me',
    description: 'Complete 14-step structured guide from fundamentals to practice',
  },
  {
    id: 'explain_simply',
    label: 'Explain Simply',
    shortLabel: 'Simply',
    description: 'Simple English or Telugu-English analogies without heavy jargon',
  },
  {
    id: 'explain_code',
    label: 'Explain Code',
    shortLabel: 'Explain Code',
    description: 'Line-by-line walkthrough of inputs, execution flow, and output',
  },
  {
    id: 'code_with_me',
    label: 'Code With Me',
    shortLabel: 'Code With Me',
    description: 'Step-by-step guided interactive coding exercise',
  },
  {
    id: 'give_hints',
    label: 'Give Me Hints',
    shortLabel: 'Hints',
    description: 'Progressive hints without spoiling the full answer immediately',
  },
  {
    id: 'test_knowledge',
    label: 'Test My Knowledge',
    shortLabel: 'Quiz Me',
    description: 'Topic-specific MCQs, short questions, and a coding challenge',
  },
  {
    id: 'real_world',
    label: 'Real-World Application',
    shortLabel: 'Real World',
    description: 'How engineers use this concept in production & AI systems',
  },
  {
    id: 'revision',
    label: 'Revision',
    shortLabel: 'Revision',
    description: 'Concise summary of key takeaways and revision drills',
  },
  {
    id: 'ask_anything',
    label: 'Ask Anything',
    shortLabel: 'Ask Anything',
    description: 'Open Q&A grounded in your current course and prerequisites',
  },
];
