export type ContentStatus = 'draft' | 'published' | 'archived' | 'deleted';

export type SyncStatus =
  | 'draft'
  | 'pending'
  | 'processing'
  | 'synced'
  | 'failed'
  | 'outdated'
  | 'archived'
  | 'deleted';

export type TeachingMode =
  | 'teach_me'
  | 'explain_simply'
  | 'explain_code'
  | 'code_with_me'
  | 'give_hints'
  | 'test_knowledge'
  | 'real_world'
  | 'revision'
  | 'ask_anything';

export type LanguageStyle = 'standard' | 'simple_english' | 'telugu_english';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SubtopicCodeExample {
  language: 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css';
  title: string;
  code: string;
  caption: string;
}

export interface SubtopicExercise {
  language: 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css';
  prompt: string;
  instructions: string[];
  starterCode: string;
  solutionCode: string;
  hint: string;
  sqlSetup?: string;
  expectedOutputContains?: string[];
  expectedSqlColumns?: string[];
  expectedSqlRowCount?: number;
  expectedSqlFirstCell?: string;
  testDescription: string;
}

export interface ContentBlock {
  type: 'heading' | 'paragraph' | 'bullets' | 'code' | 'table' | 'image' | 'callout';
  title?: string;
  text?: string;
  items?: string[];
  language?: string;
  code?: string;
  imageUrl?: string;
  caption?: string;
  headers?: string[];
  rows?: string[][];
}

export interface CurriculumSubtopic {
  id: string;
  topicId: string;
  title: string;
  explanation: string;
  sortOrder: number;
  contentBlocks: ContentBlock[];
  codeExamples: SubtopicCodeExample[];
  exercise?: SubtopicExercise | null;
  hints: string[];
  solution: string;
  references: { label: string; url: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumTopic {
  id: string;
  courseId: string;
  chapterId: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  xpReward: number;
  sortOrder: number;
  status: ContentStatus;
  learningObjectives: string[];
  prerequisites: string[];
  importantConcepts: string[];
  realWorldApplications: string[];
  contentBlocks: ContentBlock[];
  codeExample?: SubtopicCodeExample | null;
  exercise?: SubtopicExercise | null;
  quiz?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  } | null;
  currentRevisionId: string | null;
  currentRevisionNumber: number;
  syncedRevisionId: string | null;
  syncedRevisionNumber: number;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  subtopics: CurriculumSubtopic[];
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumChapter {
  id: string;
  courseId: string;
  title: string;
  description: string;
  sortOrder: number;
  status: ContentStatus;
  topics: CurriculumTopic[];
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumCourse {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  technology: string;
  difficulty: DifficultyLevel;
  durationHours: number;
  instructor: {
    name: string;
    role: string;
    bio: string;
  };
  enrollmentCount: number;
  rating: number;
  isFeatured?: boolean;
  isNew?: boolean;
  image?: string;
  accentColor: string;
  status: ContentStatus;
  sortOrder: number;
  learningOutcomes: string[];
  prerequisites: string[];
  skills: string[];
  faq: { q: string; a: string }[];
  chapters: CurriculumChapter[];
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeSyncJob {
  id: string;
  idempotencyKey: string;
  eventType: 'publish' | 'update' | 'delete' | 'unpublish' | 'reindex';
  scope: 'topic' | 'chapter' | 'course' | 'all';
  targetId: string;
  targetTitle: string;
  revisionId: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  chunksIndexed: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudentTopicMasteryRecord {
  userId: string;
  courseId: string;
  topicId: string;
  masteryScore: number;
  masteryLevel: 'novice' | 'developing' | 'proficient' | 'mastered';
  currentLevel: 'beginner' | 'intermediate' | 'advanced';
  exerciseAttempts: number;
  correctAnswers: number;
  incorrectAnswers: number;
  knowledgeCheckScore: number;
  misunderstoodConcepts: string[];
  learningPreferences: {
    languageStyle?: LanguageStyle;
    pace?: 'slow' | 'balanced' | 'fast';
  };
  completed: boolean;
  updatedAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}
