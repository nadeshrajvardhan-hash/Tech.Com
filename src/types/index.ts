export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type CodingLanguage = 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css';
export type UserRole = 'student' | 'admin';
export type SubscriptionPlan = 'free' | 'pro' | 'student' | 'team';

export interface CodeExercise {
  language: CodingLanguage;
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

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  type: 'interactive' | 'quiz' | 'reading';
  summary: string;
  videoDuration?: string;
  theory: string[];
  codeExample?: {
    language: CodingLanguage;
    code: string;
    caption: string;
  };
  exercise?: CodeExercise;
  quiz?: QuizQuestion;
  xpReward: number;
}

export interface Chapter {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  technology: string;
  difficulty: Difficulty;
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
  learningOutcomes: string[];
  prerequisites: string[];
  skills: string[];
  chapters: Chapter[];
  faq: { q: string; a: string }[];
  isCustom?: boolean;
  isShowcase?: boolean;
  plannedDurationHours?: number;
  plannedTopics?: string[];
}

export interface Track {
  id: string;
  slug: string;
  type: 'career' | 'skill';
  title: string;
  description: string;
  difficulty: Difficulty;
  durationHours: number;
  enrollmentCount: number;
  technology: string;
  skills: string[];
  courseSlugs: string[];
  outcomes: string[];
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  overview: string;
  category: string;
  technology: string;
  language: CodingLanguage;
  difficulty: Difficulty;
  durationMinutes: number;
  featured?: boolean;
  image?: string;
  datasetName: string;
  datasetDescription: string;
  datasetColumns: { name: string; type: string; desc: string }[];
  learningObjectives: string[];
  steps: { id: string; title: string; instruction: string }[];
  starterCode: string;
  sqlSetup?: string;
  isCustom?: boolean;
}

export interface CertificationQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
}

export interface Certification {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  durationMinutes: number;
  passingScore: number;
  description: string;
  skillsMeasured: string[];
  eligibility: string[];
  questions: CertificationQuestion[];
}

export interface CodeAlong {
  id: string;
  slug: string;
  title: string;
  host: string;
  hostRole: string;
  technology: string;
  difficulty: Difficulty;
  durationMinutes: number;
  dateLabel: string;
  summary: string;
  starterLanguage: CodingLanguage;
  starterCode: string;
  topics: string[];
}

export interface ResourceArticle {
  id: string;
  slug: string;
  title: string;
  type: 'Article' | 'Tutorial' | 'Cheat Sheet' | 'Webinar' | 'Guide' | 'Documentation';
  category: string;
  readMinutes: number;
  publishedDate: string;
  summary: string;
  content: string[];
  codeBlock?: { language: string; code: string };
  relatedCourseSlug: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  bio?: string;
  avatarUrl?: string;
  interests?: string[];
  skillLevel?: Difficulty;
  learningGoal?: string;
  onboardingCompleted: boolean;
  plan: SubscriptionPlan;
  theme?: 'light' | 'dark';
  notificationsEnabled?: boolean;
  weeklyGoalMinutes?: number;
  streakDays: number;
  totalMinutes: number;
  xp: number;
  bookmarkedResources?: string[];
  savedCourses?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EnrollmentRecord {
  id: string;
  userId: string;
  itemId: string;
  itemType: 'course' | 'track';
  completedLessons: string[];
  progressPercent: number;
  status: 'active' | 'completed';
  lastLessonId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectSubmissionRecord {
  id: string;
  userId: string;
  projectId: string;
  language: CodingLanguage;
  code: string;
  notes?: string;
  completedSteps: string[];
  status: 'draft' | 'submitted';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  userId: string;
  userName: string;
  certificationId: string;
  certificationTitle: string;
  score: number;
  verificationCode: string;
  issuedAt?: unknown;
}

export interface WorkspaceRecord {
  id: string;
  userId: string;
  title: string;
  language: CodingLanguage;
  code: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface TutorSessionRecord {
  id: string;
  userId: string;
  title: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  messages: TutorMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLogRecord {
  id: string;
  userId: string;
  date: string;
  minutes: number;
  lessonsCompleted: number;
  xpEarned: number;
  updatedAt?: unknown;
}
