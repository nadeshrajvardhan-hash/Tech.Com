import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatFriendlyError,
  handleFirestoreError,
  logOut,
  OperationType,
  sendPasswordReset,
  signInWithEmail,
  signInWithGithub,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase';
import { CORE_PROJECTS } from '../data/catalog';
import { BRANCH_SHOWCASE_COURSES } from '../data/branchShowcaseCourses';
import {
  apiRequest,
  type CurriculumCourse,
  type StudentTopicMasteryRecord,
} from '../lib/api';
import type {
  ActivityLogRecord,
  CertificateRecord,
  CodingLanguage,
  Course,
  Difficulty,
  EnrollmentRecord,
  ProjectItem,
  ProjectSubmissionRecord,
  SubscriptionPlan,
  TutorMessage,
  TutorSessionRecord,
  UserProfile,
  UserRole,
  WorkspaceRecord,
} from '../types';

const BOOTSTRAP_ADMIN_EMAIL = 'nadesh.rajvardhan@gmail.com';

export const LEGACY_SPARSE_COURSE_IDS = new Set([
  'python-fundamentals',
  'sql-analytics-mastery',
  'applied-ai-engineering',
  'machine-learning-foundations',
  'javascript-data-apps',
  'data-science-statistics',
  'data-analysis-storytelling',
  'fastapi-production-services',
  'cloud-computing-architecture',
  'excel-financial-modeling',
]);

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'item';
}

export interface BillingReceipt {
  id: string;
  planId: SubscriptionPlan;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  seats: number;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  promoCode?: string;
  paidAt: string;
}

interface AppContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isOwner: boolean;
  theme: 'light' | 'dark';
  setThemeMode: (mode: 'light' | 'dark') => void;
  toggleTheme: () => void;
  dailyXpGoal: number;
  setDailyXpGoal: (xp: number) => void;
  billingReceipts: BillingReceipt[];
  recordBillingReceipt: (receipt: BillingReceipt) => void;
  awardPracticeXp: (xp: number, minutes: number, label?: string) => Promise<void>;
  signIn: () => Promise<string | null>;
  signInWithGithubAccount: () => Promise<string | null>;
  signUpWithEmailAccount: (displayName: string, email: string, password: string) => Promise<string | null>;
  signInWithEmailAccount: (email: string, password: string) => Promise<string | null>;
  sendPasswordResetLink: (email: string) => Promise<string | null>;
  justSignedIn: boolean;
  clearJustSignedIn: () => void;
  signOutUser: () => Promise<void>;
  courses: Course[];
  curriculumLoaded: boolean;
  publishedCurriculum: CurriculumCourse[];
  refreshPublishedCurriculum: () => Promise<void>;
  topicMastery: StudentTopicMasteryRecord[];
  refreshStudentMastery: () => Promise<void>;
  recordMasteryEvent: (payload: {
    courseId: string;
    topicId: string;
    subtopicId?: string;
    eventType: 'view' | 'exercise_attempt' | 'knowledge_check';
    passed?: boolean;
    submittedCode?: string;
    errorSummary?: string;
    feedback?: string;
    knowledgeCheckScore?: number;
    misunderstoodConcept?: string;
  }) => Promise<void>;
  projects: ProjectItem[];
  enrollments: EnrollmentRecord[];
  submissions: ProjectSubmissionRecord[];
  certificates: CertificateRecord[];
  workspaces: WorkspaceRecord[];
  tutorSessions: TutorSessionRecord[];
  activityLogs: ActivityLogRecord[];
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  enrollInItem: (itemId: string, itemType: 'course' | 'track') => Promise<boolean>;
  completeLesson: (
    courseId: string,
    lessonId: string,
    totalLessons: number,
    xpReward: number,
    durationMinutes: number
  ) => Promise<void>;
  saveProjectSubmission: (
    projectId: string,
    language: CodingLanguage,
    code: string,
    completedSteps: string[],
    status: 'draft' | 'submitted',
    notes?: string
  ) => Promise<void>;
  issueCertificate: (
    certificationId: string,
    certificationTitle: string,
    score: number
  ) => Promise<CertificateRecord | null>;
  saveWorkspace: (
    workspaceId: string,
    title: string,
    language: CodingLanguage,
    code: string
  ) => Promise<void>;
  deleteWorkspace: (workspaceId: string) => Promise<void>;
  saveTutorSession: (
    sessionId: string,
    title: string,
    level: 'beginner' | 'intermediate' | 'advanced',
    messages: TutorMessage[]
  ) => Promise<void>;
  deleteTutorSession: (sessionId: string) => Promise<void>;
  updateProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'bio'
        | 'interests'
        | 'skillLevel'
        | 'learningGoal'
        | 'onboardingCompleted'
        | 'plan'
        | 'theme'
        | 'notificationsEnabled'
        | 'weeklyGoalMinutes'
        | 'bookmarkedResources'
        | 'savedCourses'
      >
    >
  ) => Promise<void>;
  toggleBookmarkResource: (slug: string) => Promise<void>;
  toggleSaveCourse: (slug: string) => Promise<void>;
  // Admin methods
  createCustomCourse: (input: {
    title: string;
    description: string;
    category: string;
    technology: string;
    difficulty: Difficulty;
    durationHours: number;
    instructor: string;
    lessonsCount: number;
  }) => Promise<void>;
  deleteCustomCourse: (slug: string) => Promise<void>;
  createCustomProject: (input: {
    title: string;
    description: string;
    category: string;
    technology: string;
    difficulty: Difficulty;
    durationMinutes: number;
  }) => Promise<void>;
  deleteCustomProject: (slug: string) => Promise<void>;
  fetchAllUsersAdmin: () => Promise<UserProfile[]>;
  updateUserRoleAdmin: (targetUid: string, role: UserRole) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [tutorSessions, setTutorSessions] = useState<TutorSessionRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [customCourses, setCustomCourses] = useState<Course[]>([]);
  const [customProjects, setCustomProjects] = useState<ProjectItem[]>([]);
  const [publishedCurriculum, setPublishedCurriculum] = useState<CurriculumCourse[]>([]);
  const [curriculumLoaded, setCurriculumLoaded] = useState(false);
  const [topicMastery, setTopicMastery] = useState<StudentTopicMasteryRecord[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [justSignedIn, setJustSignedIn] = useState(false);
  const pendingDisplayNameRef = useRef<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('kestrel-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [dailyXpGoal, setDailyXpGoalState] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = Number(window.localStorage.getItem('tech_daily_xp_goal'));
      if (Number.isFinite(saved) && saved >= 50 && saved <= 2000) return saved;
    }
    return 250;
  });

  const [billingReceipts, setBillingReceipts] = useState<BillingReceipt[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('tech_billing_receipts');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // Ignore parse errors
      }
    }
    return [];
  });

  const setDailyXpGoal = useCallback((xp: number) => {
    const safe = Math.max(50, Math.min(2000, Math.round(xp)));
    setDailyXpGoalState(safe);
    try {
      window.localStorage.setItem('tech_daily_xp_goal', String(safe));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const recordBillingReceipt = useCallback((receipt: BillingReceipt) => {
    setBillingReceipts((prev) => {
      const next = [receipt, ...prev].slice(0, 25);
      try {
        window.localStorage.setItem('tech_billing_receipts', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      window.localStorage.setItem('kestrel-theme', theme);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [theme]);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ message, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
        toastTimerRef.current = null;
      }, 3600);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load admin-created custom catalog entries (public read)
  const loadCustomCatalog = useCallback(async () => {
    try {
      const [cSnap, pSnap] = await Promise.all([
        getDocs(query(collection(db, 'custom_courses'), limit(30))),
        getDocs(query(collection(db, 'custom_projects'), limit(30))),
      ]);
      const loadedCourses: Course[] = cSnap.docs.map((d) => {
        const data = d.data();
        const slug = String(data.slug || d.id);
        return {
          id: slug,
          slug,
          title: String(data.title || 'Untitled Course'),
          shortDescription: String(data.description || '').slice(0, 140),
          description: String(data.description || ''),
          category: String(data.category || 'Python'),
          technology: String(data.technology || 'Python'),
          difficulty: (data.difficulty as Difficulty) || 'Beginner',
          durationHours: Number(data.durationHours || 3),
          instructor: {
            name: String(data.instructor || 'tech.com Faculty'),
            role: 'Course Instructor',
            bio: 'Curriculum author at tech.com.',
          },
          enrollmentCount: 120,
          rating: 4.9,
          isNew: true,
          isCustom: true,
          accentColor: '#B91C1C',
          learningOutcomes: [
            'Apply hands-on techniques through guided coding drills',
            'Build portfolio-ready solutions in the browser workspace',
          ],
          prerequisites: ['Basic familiarity with the topic'],
          skills: [String(data.technology || 'Python'), String(data.category || 'Engineering')],
          chapters: [
            {
              id: `${slug}-ch1`,
              title: 'Chapter 1: Hands-On Practice',
              description: 'Interactive coding lab for this custom course.',
              lessons: [
                {
                  id: `${slug}-l1`,
                  title: 'Interactive Coding Drill',
                  durationMinutes: 15,
                  type: 'interactive',
                  summary: String(data.description || 'Complete the interactive coding lab.'),
                  theory: [String(data.description || 'Practice writing and executing code in the sandbox.')],
                  exercise: {
                    language: data.technology === 'SQL' ? 'sql' : data.technology === 'JavaScript' ? 'javascript' : 'python',
                    prompt: `Run a starter script for ${String(data.title || 'this course')} and print "Ready".`,
                    instructions: ['Execute the starter snippet and verify output contains Ready.'],
                    starterCode:
                      data.technology === 'SQL'
                        ? `SELECT 'Ready' AS status;`
                        : data.technology === 'JavaScript'
                        ? `console.log("Ready");`
                        : `print("Ready")`,
                    solutionCode:
                      data.technology === 'SQL'
                        ? `SELECT 'Ready' AS status;`
                        : data.technology === 'JavaScript'
                        ? `console.log("Ready");`
                        : `print("Ready")`,
                    hint: 'Click Run Code then Submit Answer to complete the lesson.',
                    expectedOutputContains: ['Ready'],
                    expectedSqlColumns: data.technology === 'SQL' ? ['status'] : undefined,
                    testDescription: 'Output must confirm Ready.',
                  },
                  xpReward: 120,
                },
              ],
            },
          ],
          faq: [],
        };
      });
      setCustomCourses(loadedCourses);

      const loadedProjects: ProjectItem[] = pSnap.docs.map((d) => {
        const data = d.data();
        const slug = String(data.slug || d.id);
        const lang: CodingLanguage =
          data.technology === 'SQL' ? 'sql' : data.technology === 'JavaScript' ? 'javascript' : 'python';
        return {
          id: slug,
          slug,
          title: String(data.title || 'Untitled Project'),
          description: String(data.description || ''),
          overview: String(data.description || ''),
          category: String(data.category || 'Data Analysis'),
          technology: String(data.technology || 'Python'),
          language: lang,
          difficulty: (data.difficulty as Difficulty) || 'Intermediate',
          durationMinutes: Number(data.durationMinutes || 45),
          isCustom: true,
          datasetName: 'project_sample_dataset.json',
          datasetDescription: 'Curated sandbox dataset for this practical project.',
          datasetColumns: [{ name: 'record_id', type: 'int', desc: 'Unique identifier' }],
          learningObjectives: ['Explore the dataset', 'Submit a reproducible solution'],
          steps: [
            { id: 's1', title: 'Inspect data', instruction: 'Run the starter script in the workspace.' },
            { id: 's2', title: 'Summarize insights', instruction: 'Print key findings and submit.' },
          ],
          starterCode:
            lang === 'sql'
              ? `SELECT 'Project Ready' AS status;`
              : lang === 'javascript'
              ? `console.log("Project Ready");`
              : `print("Project Ready")\n`,
        };
      });
      setCustomProjects(loadedProjects);
    } catch (err) {
      console.error('Failed loading custom catalog:', err);
    }
  }, []);

  const refreshPublishedCurriculum = useCallback(async () => {
    try {
      const data = await apiRequest<{ courses: CurriculumCourse[] }>('/api/curriculum/published');
      if (Array.isArray(data.courses)) {
        const filtered = data.courses.filter((c) => {
          const isLegacySparse =
            LEGACY_SPARSE_COURSE_IDS.has(c.id) || LEGACY_SPARSE_COURSE_IDS.has(c.slug);
          if (!isLegacySparse) return true;
          const totalTopics = c.chapters.reduce((sum, ch) => sum + ch.topics.length, 0);
          return totalTopics >= 6;
        });
        setPublishedCurriculum(filtered);
      }
    } catch {
      // Backend temporarily unavailable
    } finally {
      setCurriculumLoaded(true);
    }
  }, []);

  const refreshStudentMastery = useCallback(async () => {
    if (!auth.currentUser) {
      setTopicMastery([]);
      return;
    }
    try {
      const data = await apiRequest<{ mastery: StudentTopicMasteryRecord[] }>(
        '/api/student/topic-mastery'
      );
      setTopicMastery(data.mastery || []);
    } catch {
      // non-fatal
    }
  }, []);

  const recordMasteryEvent = useCallback(
    async (payload: {
      courseId: string;
      topicId: string;
      subtopicId?: string;
      eventType: 'view' | 'exercise_attempt' | 'knowledge_check';
      passed?: boolean;
      submittedCode?: string;
      errorSummary?: string;
      feedback?: string;
      knowledgeCheckScore?: number;
      misunderstoodConcept?: string;
    }) => {
      if (!auth.currentUser) return;
      try {
        await apiRequest('/api/student/lesson-complete', {
          method: 'POST',
          body: payload,
        });
        await refreshStudentMastery();
      } catch {
        // non-fatal
      }
    },
    [refreshStudentMastery]
  );

  useEffect(() => {
    loadCustomCatalog();
    refreshPublishedCurriculum();
  }, [loadCustomCatalog, refreshPublishedCurriculum]);

  const loadUserRecords = useCallback(async (uid: string) => {
    try {
      const [eSnap, sSnap, cSnap, wSnap, tSnap, aSnap] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'project_submissions'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'certificates'), where('userId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'workspaces'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'tutor_sessions'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'activity_logs'), where('userId', '==', uid), limit(30))),
      ]);

      setEnrollments(eSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnrollmentRecord, 'id'>) })));
      setSubmissions(sSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSubmissionRecord, 'id'>) })));
      setCertificates(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CertificateRecord, 'id'>) })));
      setWorkspaces(wSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkspaceRecord, 'id'>) })));
      setTutorSessions(tSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TutorSessionRecord, 'id'>) })));
      setActivityLogs(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLogRecord, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'user_records');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setProfile(null);
        setEnrollments([]);
        setSubmissions([]);
        setCertificates([]);
        setWorkspaces([]);
        setTutorSessions([]);
        setActivityLogs([]);
        setTopicMastery([]);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        const isBootstrap =
          fbUser.emailVerified && fbUser.email === BOOTSTRAP_ADMIN_EMAIL;

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.theme === 'dark' || data.theme === 'light') {
            setTheme(data.theme);
          }
        } else {
          const resolvedPendingName = pendingDisplayNameRef.current?.trim();
          pendingDisplayNameRef.current = null;
          const newProfile: UserProfile = {
            uid: fbUser.uid,
            displayName: (
              resolvedPendingName ||
              fbUser.displayName ||
              fbUser.email?.split('@')[0] ||
              'Learner'
            ).slice(0, 100),
            email: (fbUser.email || 'learner@tech.com').slice(0, 200),
            role: isBootstrap ? 'admin' : 'student',
            bio: '',
            avatarUrl: (fbUser.photoURL || '').slice(0, 500),
            interests: ['Python', 'SQL'],
            skillLevel: 'Beginner',
            learningGoal: 'Build real-world data and software engineering skills',
            onboardingCompleted: false,
            plan: 'free',
            theme,
            notificationsEnabled: true,
            weeklyGoalMinutes: 120,
            streakDays: 1,
            totalMinutes: 0,
            xp: 0,
            bookmarkedResources: [],
            savedCourses: [],
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }

        await loadUserRecords(fbUser.uid);
        await refreshStudentMastery();
      } catch (err) {
        console.error('Auth sync error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadUserRecords, refreshStudentMastery]);

  const isOwner = useMemo(() => {
    if (!user) return false;
    return Boolean(user.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL);
  }, [user]);

  const isAdmin = useMemo(() => {
    if (!user) return false;
    if (isOwner) return true;
    return profile?.role === 'admin';
  }, [user, profile, isOwner]);

  const courses = useMemo(() => {
    const normalizeBranchCategory = (rawCat: string, tech: string): string => {
      const val = `${rawCat} ${tech}`.toLowerCase();
      if (['cse', 'cse-aiml', 'cse-ds', 'csa', 'ece / core', 'it / software'].includes(rawCat.toLowerCase())) {
        return rawCat;
      }
      if (val.includes('python') || val.includes('java') || val.includes('sql')) return 'CSE';
      if (val.includes('ai') || val.includes('machine learning') || val.includes('deep learning')) return 'CSE-AIML';
      if (val.includes('data science') || val.includes('analytics')) return 'CSE-DS';
      if (val.includes('security') || val.includes('cloud') || val.includes('linux')) return 'CSA';
      if (val.includes('embedded') || val.includes('iot') || val.includes('vlsi')) return 'ECE / Core';
      return 'CSE';
    };

    const hydrated: Course[] = publishedCurriculum.map((c) => {
      const totalLessonMinutes = c.chapters.reduce(
        (sum, ch) => sum + ch.topics.reduce((tSum, t) => tSum + (t.durationMinutes || 0), 0),
        0
      );
      const exactHours =
        totalLessonMinutes > 0 ? Math.max(1, Math.round(totalLessonMinutes / 60)) : c.durationHours;
      const isJavaCourse =
        c.slug === 'java-programming-masterclass' || c.technology.toLowerCase() === 'java';
      const resolvedImage =
        isJavaCourse &&
        (!c.image || c.image.includes('course_python_ai_1796973098043'))
          ? '/src/assets/images/course_java_jvm_1797358101127.jpg'
          : c.image;

      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        shortDescription: c.shortDescription || c.description.slice(0, 140),
        description: c.description,
        category: normalizeBranchCategory(c.category, c.technology),
        technology: c.technology,
        difficulty: c.difficulty,
        durationHours: exactHours,
        instructor: c.instructor,
        enrollmentCount: c.enrollmentCount || 1,
        rating: c.rating || 4.9,
        isFeatured: c.isFeatured,
        isNew: c.isNew,
        image: resolvedImage,
        accentColor: c.accentColor || '#B91C1C',
        learningOutcomes: c.learningOutcomes,
        prerequisites: c.prerequisites.length ? c.prerequisites : ['No prior experience required'],
        skills: c.skills,
        faq: c.faq,
        chapters: c.chapters.map((ch) => ({
        id: ch.id,
        title: ch.title,
        description: ch.description,
        lessons: ch.topics.map((t) => ({
          id: t.id,
          title: t.title,
          durationMinutes: t.durationMinutes,
          type: t.exercise ? 'interactive' : t.quiz ? 'quiz' : 'reading',
          summary: t.summary,
          theory: t.description ? t.description.split('\n\n').filter(Boolean) : [t.summary],
          codeExample: t.codeExample
            ? {
                language: t.codeExample.language,
                code: t.codeExample.code,
                caption: t.codeExample.caption,
              }
            : undefined,
          exercise: t.exercise || undefined,
          quiz: t.quiz || undefined,
          xpReward: t.xpReward,
        })),
      })),
      };
    });
    const existingSlugs = new Set(hydrated.map((c) => c.slug));
    const extras = customCourses.filter((c) => !existingSlugs.has(c.slug));
    for (const e of extras) existingSlugs.add(e.slug);
    const showcaseExtras = BRANCH_SHOWCASE_COURSES.filter((c) => !existingSlugs.has(c.slug));
    return [...hydrated, ...extras, ...showcaseExtras];
  }, [publishedCurriculum, customCourses]);
  const projects = useMemo(() => [...CORE_PROJECTS, ...customProjects], [customProjects]);

  const setThemeMode = useCallback(
    (next: 'light' | 'dark') => {
      setTheme((prev) => {
        if (prev === next) return prev;
        if (user && profile) {
          updateDoc(doc(db, 'users', user.uid), {
            theme: next,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        return next;
      });
    },
    [user, profile]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (user && profile) {
        updateDoc(doc(db, 'users', user.uid), {
          theme: next,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      return next;
    });
  }, [user, profile]);

  const clearJustSignedIn = useCallback(() => {
    setJustSignedIn(false);
  }, []);

  const signIn = useCallback(async (): Promise<string | null> => {
    try {
      setJustSignedIn(true);
      await signInWithGoogle();
      showToast('Signed in successfully.', 'success');
      return null;
    } catch (err: unknown) {
      setJustSignedIn(false);
      const msg = formatFriendlyError(err, 'Sign-in cancelled.');
      showToast(msg, 'error');
      return msg;
    }
  }, [showToast]);

  const signInWithGithubAccount = useCallback(async (): Promise<string | null> => {
    try {
      setJustSignedIn(true);
      await signInWithGithub();
      showToast('Signed in with GitHub.', 'success');
      return null;
    } catch (err: unknown) {
      setJustSignedIn(false);
      const msg = formatFriendlyError(err, 'GitHub sign-in failed.');
      showToast(msg, 'error');
      return msg;
    }
  }, [showToast]);

  const signUpWithEmailAccount = useCallback(
    async (displayName: string, email: string, password: string): Promise<string | null> => {
      try {
        const cleanName = displayName.trim();
        pendingDisplayNameRef.current = cleanName || null;
        setJustSignedIn(true);
        await signUpWithEmail(cleanName, email, password);
        showToast('Account created successfully.', 'success');
        return null;
      } catch (err: unknown) {
        pendingDisplayNameRef.current = null;
        setJustSignedIn(false);
        const msg = formatFriendlyError(err, 'Unable to create account.');
        showToast(msg, 'error');
        return msg;
      }
    },
    [showToast]
  );

  const signInWithEmailAccount = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        setJustSignedIn(true);
        await signInWithEmail(email, password);
        showToast('Signed in successfully.', 'success');
        return null;
      } catch (err: unknown) {
        setJustSignedIn(false);
        const msg = formatFriendlyError(err, 'Unable to sign in.');
        showToast(msg, 'error');
        return msg;
      }
    },
    [showToast]
  );

  const sendPasswordResetLink = useCallback(
    async (email: string): Promise<string | null> => {
      try {
        await sendPasswordReset(email);
        showToast('Password reset email sent. Check your inbox.', 'success');
        return null;
      } catch (err: unknown) {
        const msg = formatFriendlyError(err, 'Unable to send password reset email.');
        showToast(msg, 'error');
        return msg;
      }
    },
    [showToast]
  );

  const signOutUser = useCallback(async () => {
    setJustSignedIn(false);
    await logOut();
    showToast('Signed out.', 'info');
  }, [showToast]);

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfile,
          | 'displayName'
          | 'bio'
          | 'interests'
          | 'skillLevel'
          | 'learningGoal'
          | 'onboardingCompleted'
          | 'plan'
          | 'theme'
          | 'notificationsEnabled'
          | 'weeklyGoalMinutes'
          | 'bookmarkedResources'
          | 'savedCourses'
        >
      >
    ) => {
      if (!user) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const enrollInItem = useCallback(
    async (itemId: string, itemType: 'course' | 'track'): Promise<boolean> => {
      if (!user) return false;
      const docId = sanitizeId(`${user.uid}_${itemId}`);
      const existing = enrollments.find((e) => e.id === docId);
      if (existing) return true;

      const payload: Omit<EnrollmentRecord, 'id'> = {
        userId: user.uid,
        itemId: sanitizeId(itemId),
        itemType,
        completedLessons: [],
        progressPercent: 0,
        status: 'active',
        lastLessonId: '',
      };
      try {
        await setDoc(doc(db, 'enrollments', docId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setEnrollments((prev) => [...prev, { id: docId, ...payload }]);
        showToast(`Enrolled in ${itemType}!`, 'success');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `enrollments/${docId}`);
      }
    },
    [user, enrollments, showToast]
  );

  const completeLesson = useCallback(
    async (
      courseId: string,
      lessonId: string,
      totalLessons: number,
      xpReward: number,
      durationMinutes: number
    ) => {
      if (!user || !profile) return;
      const docId = sanitizeId(`${user.uid}_${courseId}`);
      const existing = enrollments.find((e) => e.id === docId);
      const prevCompleted = existing?.completedLessons ?? [];
      const alreadyDone = prevCompleted.includes(lessonId);
      const nextCompleted = alreadyDone
        ? prevCompleted
        : [...prevCompleted, lessonId].slice(0, 300);
      const pct = Math.min(100, Math.round((nextCompleted.length / Math.max(1, totalLessons)) * 100));
      const nextStatus: 'active' | 'completed' = pct >= 100 ? 'completed' : 'active';

      try {
        if (existing) {
          await updateDoc(doc(db, 'enrollments', docId), {
            completedLessons: nextCompleted,
            progressPercent: pct,
            status: nextStatus,
            lastLessonId: lessonId,
            updatedAt: serverTimestamp(),
          });
          setEnrollments((prev) =>
            prev.map((e) =>
              e.id === docId
                ? { ...e, completedLessons: nextCompleted, progressPercent: pct, status: nextStatus, lastLessonId: lessonId }
                : e
            )
          );
        } else {
          const payload: Omit<EnrollmentRecord, 'id'> = {
            userId: user.uid,
            itemId: sanitizeId(courseId),
            itemType: 'course',
            completedLessons: nextCompleted,
            progressPercent: pct,
            status: nextStatus,
            lastLessonId: lessonId,
          };
          await setDoc(doc(db, 'enrollments', docId), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setEnrollments((prev) => [...prev, { id: docId, ...payload }]);
        }

        if (!alreadyDone) {
          const safeXpReward = Math.max(0, Math.min(5000, Math.round(Number(xpReward) || 0)));
          const safeDuration = Math.max(1, Math.min(240, Math.round(Number(durationMinutes) || 1)));
          const nextXp = Math.max(0, Math.min(10000000, Math.round((profile.xp || 0) + safeXpReward)));
          const nextMins = Math.max(0, Math.min(10000000, Math.round((profile.totalMinutes || 0) + safeDuration)));
          const nextStreak = Math.max(1, Math.min(10000, Math.round(profile.streakDays || 1)));
          await updateDoc(doc(db, 'users', user.uid), {
            xp: nextXp,
            totalMinutes: nextMins,
            streakDays: nextStreak,
            updatedAt: serverTimestamp(),
          });
          setProfile((prev) =>
            prev ? { ...prev, xp: nextXp, totalMinutes: nextMins, streakDays: nextStreak } : prev
          );

          const dateKey = todayIsoDate();
          const logId = sanitizeId(`${user.uid}_${dateKey}`);
          const existingLog = activityLogs.find((l) => l.id === logId);
          if (existingLog) {
            const updatedLog = {
              minutes: Math.min(1440, Math.round(existingLog.minutes + safeDuration)),
              lessonsCompleted: Math.min(200, Math.round(existingLog.lessonsCompleted + 1)),
              xpEarned: Math.min(50000, Math.round(existingLog.xpEarned + safeXpReward)),
            };
            await updateDoc(doc(db, 'activity_logs', logId), {
              ...updatedLog,
              updatedAt: serverTimestamp(),
            });
            setActivityLogs((prev) =>
              prev.map((l) => (l.id === logId ? { ...l, ...updatedLog } : l))
            );
          } else {
            const newLog: ActivityLogRecord = {
              id: logId,
              userId: user.uid,
              date: dateKey,
              minutes: Math.min(1440, safeDuration),
              lessonsCompleted: 1,
              xpEarned: Math.min(50000, safeXpReward),
            };
            await setDoc(doc(db, 'activity_logs', logId), {
              userId: newLog.userId,
              date: newLog.date,
              minutes: newLog.minutes,
              lessonsCompleted: newLog.lessonsCompleted,
              xpEarned: newLog.xpEarned,
              updatedAt: serverTimestamp(),
            });
            setActivityLogs((prev) => [...prev, newLog]);
          }
          showToast(`Lesson completed! +${safeXpReward} XP`, 'success');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `enrollments/${docId}`);
      }
    },
    [user, profile, enrollments, activityLogs, showToast]
  );

  const awardPracticeXp = useCallback(
    async (xp: number, minutes: number, label = 'Practice completed') => {
      const safeXp = Math.max(0, Math.min(2000, Math.round(xp)));
      const safeMins = Math.max(1, Math.min(120, Math.round(minutes)));
      if (!user || !profile) {
        showToast(`${label}! +${safeXp} XP (Sign in to save across devices)`, 'success');
        return;
      }
      try {
        const nextXp = Math.min(10000000, Math.round((profile.xp || 0) + safeXp));
        const nextMins = Math.min(1000000, Math.round((profile.totalMinutes || 0) + safeMins));
        const nextStreak = Math.max(1, Math.min(3650, Math.round(profile.streakDays || 1)));
        await updateDoc(doc(db, 'users', user.uid), {
          xp: nextXp,
          totalMinutes: nextMins,
          streakDays: nextStreak,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, xp: nextXp, totalMinutes: nextMins, streakDays: nextStreak } : prev
        );

        const dateKey = todayIsoDate();
        const logId = sanitizeId(`${user.uid}_${dateKey}`);
        const existingLog = activityLogs.find((l) => l.id === logId);
        if (existingLog) {
          const updatedLog = {
            minutes: Math.min(1440, Math.round(existingLog.minutes + safeMins)),
            lessonsCompleted: Math.min(200, Math.round(existingLog.lessonsCompleted + 1)),
            xpEarned: Math.min(50000, Math.round(existingLog.xpEarned + safeXp)),
          };
          await updateDoc(doc(db, 'activity_logs', logId), {
            ...updatedLog,
            updatedAt: serverTimestamp(),
          });
          setActivityLogs((prev) =>
            prev.map((l) => (l.id === logId ? { ...l, ...updatedLog } : l))
          );
        } else {
          const newLog: ActivityLogRecord = {
            id: logId,
            userId: user.uid,
            date: dateKey,
            minutes: Math.min(1440, safeMins),
            lessonsCompleted: 1,
            xpEarned: Math.min(50000, safeXp),
          };
          await setDoc(doc(db, 'activity_logs', logId), {
            userId: newLog.userId,
            date: newLog.date,
            minutes: newLog.minutes,
            lessonsCompleted: newLog.lessonsCompleted,
            xpEarned: newLog.xpEarned,
            updatedAt: serverTimestamp(),
          });
          setActivityLogs((prev) => [...prev, newLog]);
        }
        showToast(`${label}! +${safeXp} XP`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    [user, profile, activityLogs, showToast]
  );

  const saveProjectSubmission = useCallback(
    async (
      projectId: string,
      language: CodingLanguage,
      code: string,
      completedSteps: string[],
      status: 'draft' | 'submitted',
      notes = ''
    ) => {
      if (!user) return;
      const docId = sanitizeId(`${user.uid}_${projectId}`);
      const existing = submissions.find((s) => s.id === docId);
      const boundedCode = code.slice(0, 20000);
      const boundedNotes = notes.slice(0, 2000);
      const boundedSteps = completedSteps.slice(0, 20);
      try {
        if (existing && existing.status === 'submitted') {
          showToast('This project has already been submitted.', 'info');
          return;
        }
        if (existing && existing.status !== 'submitted') {
          await updateDoc(doc(db, 'project_submissions', docId), {
            language,
            code: boundedCode,
            notes: boundedNotes,
            completedSteps: boundedSteps,
            status,
            updatedAt: serverTimestamp(),
          });
          setSubmissions((prev) =>
            prev.map((s) =>
              s.id === docId
                ? { ...s, language, code: boundedCode, notes: boundedNotes, completedSteps: boundedSteps, status }
                : s
            )
          );
        } else if (!existing) {
          const payload: Omit<ProjectSubmissionRecord, 'id'> = {
            userId: user.uid,
            projectId: sanitizeId(projectId),
            language,
            code: boundedCode,
            notes: boundedNotes,
            completedSteps: boundedSteps,
            status,
          };
          await setDoc(doc(db, 'project_submissions', docId), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setSubmissions((prev) => [...prev, { id: docId, ...payload }]);
        }
        showToast(status === 'submitted' ? 'Project submitted and saved!' : 'Project draft saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `project_submissions/${docId}`);
      }
    },
    [user, submissions, showToast]
  );

  const issueCertificate = useCallback(
    async (
      certificationId: string,
      certificationTitle: string,
      score: number
    ): Promise<CertificateRecord | null> => {
      if (!user || !profile || score < 70) return null;
      const existing = certificates.find((c) => c.certificationId === certificationId);
      if (existing) return existing;

      const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
      const verificationCode = sanitizeId(`KST-${certificationId.slice(0, 8).toUpperCase()}-${rand}`);
      const record: CertificateRecord = {
        id: verificationCode,
        userId: user.uid,
        userName: profile.displayName.slice(0, 100),
        certificationId: sanitizeId(certificationId),
        certificationTitle: certificationTitle.slice(0, 160),
        score: Math.round(score),
        verificationCode,
      };
      try {
        await setDoc(doc(db, 'certificates', verificationCode), {
          userId: record.userId,
          userName: record.userName,
          certificationId: record.certificationId,
          certificationTitle: record.certificationTitle,
          score: record.score,
          verificationCode: record.verificationCode,
          issuedAt: serverTimestamp(),
        });
        setCertificates((prev) => [...prev, record]);
        showToast('Certificate issued and verified!', 'success');
        return record;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `certificates/${verificationCode}`);
      }
    },
    [user, profile, certificates, showToast]
  );

  const saveWorkspace = useCallback(
    async (workspaceId: string, title: string, language: CodingLanguage, code: string) => {
      if (!user) return;
      const docId = sanitizeId(workspaceId);
      const existing = workspaces.find((w) => w.id === docId);
      const cleanTitle = title.trim().slice(0, 120) || 'Untitled Workspace';
      const cleanCode = code.slice(0, 25000);
      try {
        if (existing) {
          await updateDoc(doc(db, 'workspaces', docId), {
            title: cleanTitle,
            language,
            code: cleanCode,
            updatedAt: serverTimestamp(),
          });
          setWorkspaces((prev) =>
            prev.map((w) => (w.id === docId ? { ...w, title: cleanTitle, language, code: cleanCode } : w))
          );
        } else {
          const payload: Omit<WorkspaceRecord, 'id'> = {
            userId: user.uid,
            title: cleanTitle,
            language,
            code: cleanCode,
          };
          await setDoc(doc(db, 'workspaces', docId), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setWorkspaces((prev) => [{ id: docId, ...payload }, ...prev]);
        }
        showToast('Workspace saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaces/${docId}`);
      }
    },
    [user, workspaces, showToast]
  );

  const deleteWorkspace = useCallback(
    async (workspaceId: string) => {
      if (!user) return;
      const docId = sanitizeId(workspaceId);
      try {
        await deleteDoc(doc(db, 'workspaces', docId));
        setWorkspaces((prev) => prev.filter((w) => w.id !== docId));
        showToast('Workspace deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `workspaces/${docId}`);
      }
    },
    [user, showToast]
  );

  const saveTutorSession = useCallback(
    async (
      sessionId: string,
      title: string,
      level: 'beginner' | 'intermediate' | 'advanced',
      messages: TutorMessage[]
    ) => {
      if (!user) return;
      const docId = sanitizeId(sessionId);
      const existing = tutorSessions.find((s) => s.id === docId);
      const cleanTitle = title.trim().slice(0, 140) || 'Tutor Session';
      const boundedMsgs = messages.slice(-40);
      try {
        if (existing) {
          await updateDoc(doc(db, 'tutor_sessions', docId), {
            title: cleanTitle,
            level,
            messages: boundedMsgs,
            updatedAt: serverTimestamp(),
          });
          setTutorSessions((prev) =>
            prev.map((s) => (s.id === docId ? { ...s, title: cleanTitle, level, messages: boundedMsgs } : s))
          );
        } else {
          const payload: Omit<TutorSessionRecord, 'id'> = {
            userId: user.uid,
            title: cleanTitle,
            level,
            messages: boundedMsgs,
          };
          await setDoc(doc(db, 'tutor_sessions', docId), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setTutorSessions((prev) => [{ id: docId, ...payload }, ...prev]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `tutor_sessions/${docId}`);
      }
    },
    [user, tutorSessions]
  );

  const deleteTutorSession = useCallback(
    async (sessionId: string) => {
      if (!user) return;
      const docId = sanitizeId(sessionId);
      try {
        await deleteDoc(doc(db, 'tutor_sessions', docId));
        setTutorSessions((prev) => prev.filter((s) => s.id !== docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `tutor_sessions/${docId}`);
      }
    },
    [user]
  );

  const toggleBookmarkResource = useCallback(
    async (slug: string) => {
      if (!user || !profile) {
        showToast('Sign in to bookmark resources.', 'info');
        return;
      }
      const current = profile.bookmarkedResources || [];
      const next = current.includes(slug)
        ? current.filter((s) => s !== slug)
        : [...current, slug].slice(0, 50);
      try {
        await updateProfile({ bookmarkedResources: next });
        showToast(current.includes(slug) ? 'Bookmark removed.' : 'Resource bookmarked.', 'success');
      } catch (err) {
        showToast(formatFriendlyError(err, 'Unable to update bookmark.'), 'error');
      }
    },
    [user, profile, updateProfile, showToast]
  );

  const toggleSaveCourse = useCallback(
    async (slug: string) => {
      if (!user || !profile) {
        showToast('Sign in to save courses.', 'info');
        return;
      }
      const current = profile.savedCourses || [];
      const next = current.includes(slug)
        ? current.filter((s) => s !== slug)
        : [...current, slug].slice(0, 50);
      try {
        await updateProfile({ savedCourses: next });
        showToast(current.includes(slug) ? 'Removed from saved courses.' : 'Course saved.', 'success');
      } catch (err) {
        showToast(formatFriendlyError(err, 'Unable to update saved courses.'), 'error');
      }
    },
    [user, profile, updateProfile, showToast]
  );

  // Admin Operations
  const createCustomCourse = useCallback(
    async (input: {
      title: string;
      description: string;
      category: string;
      technology: string;
      difficulty: Difficulty;
      durationHours: number;
      instructor: string;
      lessonsCount: number;
    }) => {
      if (!isAdmin) return;
      const cleanTitle = input.title.trim().slice(0, 160);
      const cleanDescription = input.description.trim().slice(0, 1000);
      if (cleanTitle.length < 2 || cleanDescription.length < 5) {
        throw new Error('Course title must be at least 2 characters and description at least 5 characters.');
      }
      const slug = sanitizeId(
        cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4)
      );
      try {
        await setDoc(doc(db, 'custom_courses', slug), {
          slug,
          title: cleanTitle,
          description: cleanDescription,
          category: input.category.trim().slice(0, 80) || 'General',
          technology: input.technology.trim().slice(0, 80) || 'Python',
          difficulty: input.difficulty,
          durationHours: Math.max(0.5, Math.min(200, Number(input.durationHours) || 3)),
          instructor: input.instructor.trim().slice(0, 100) || 'tech.com Faculty',
          lessonsCount: Math.max(1, Math.min(200, Math.round(Number(input.lessonsCount) || 4))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await loadCustomCatalog();
        showToast('Course published to catalog.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `custom_courses/${slug}`);
      }
    },
    [isAdmin, loadCustomCatalog, showToast]
  );

  const deleteCustomCourse = useCallback(
    async (slug: string) => {
      if (!isAdmin) return;
      const id = sanitizeId(slug);
      try {
        await deleteDoc(doc(db, 'custom_courses', id));
        await loadCustomCatalog();
        showToast('Course removed from catalog.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `custom_courses/${id}`);
      }
    },
    [isAdmin, loadCustomCatalog, showToast]
  );

  const createCustomProject = useCallback(
    async (input: {
      title: string;
      description: string;
      category: string;
      technology: string;
      difficulty: Difficulty;
      durationMinutes: number;
    }) => {
      if (!isAdmin) return;
      const cleanTitle = input.title.trim().slice(0, 160);
      const cleanDescription = input.description.trim().slice(0, 1000);
      if (cleanTitle.length < 2 || cleanDescription.length < 5) {
        throw new Error('Project title must be at least 2 characters and description at least 5 characters.');
      }
      const slug = sanitizeId(
        cleanTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4)
      );
      try {
        await setDoc(doc(db, 'custom_projects', slug), {
          slug,
          title: cleanTitle,
          description: cleanDescription,
          category: input.category.trim().slice(0, 80) || 'General',
          technology: input.technology.trim().slice(0, 80) || 'Python',
          difficulty: input.difficulty,
          durationMinutes: Math.max(5, Math.min(1200, Math.round(Number(input.durationMinutes) || 45))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await loadCustomCatalog();
        showToast('Project published.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `custom_projects/${slug}`);
      }
    },
    [isAdmin, loadCustomCatalog, showToast]
  );

  const deleteCustomProject = useCallback(
    async (slug: string) => {
      if (!isAdmin) return;
      const id = sanitizeId(slug);
      try {
        await deleteDoc(doc(db, 'custom_projects', id));
        await loadCustomCatalog();
        showToast('Project removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `custom_projects/${id}`);
      }
    },
    [isAdmin, loadCustomCatalog, showToast]
  );

  const fetchAllUsersAdmin = useCallback(async (): Promise<UserProfile[]> => {
    if (!isAdmin) return [];
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(50)));
      return snap.docs.map((d) => d.data() as UserProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, [isAdmin]);

  const updateUserRoleAdmin = useCallback(
    async (targetUid: string, role: UserRole) => {
      if (!isAdmin) return;
      const uid = sanitizeId(targetUid);
      try {
        await updateDoc(doc(db, 'users', uid), {
          role,
          updatedAt: serverTimestamp(),
        });
        if (role === 'admin') {
          await setDoc(doc(db, 'admins', uid), {
            uid,
            grantedAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
        }
        showToast(`Role updated to ${role}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, showToast]
  );

  const value: AppContextValue = {
    authReady,
    user,
    profile,
    isAdmin,
    isOwner,
    theme,
    setThemeMode,
    toggleTheme,
    dailyXpGoal,
    setDailyXpGoal,
    billingReceipts,
    recordBillingReceipt,
    awardPracticeXp,
    signIn,
    signInWithGithubAccount,
    signUpWithEmailAccount,
    signInWithEmailAccount,
    sendPasswordResetLink,
    justSignedIn,
    clearJustSignedIn,
    signOutUser,
    courses,
    curriculumLoaded,
    publishedCurriculum,
    refreshPublishedCurriculum,
    topicMastery,
    refreshStudentMastery,
    recordMasteryEvent,
    projects,
    enrollments,
    submissions,
    certificates,
    workspaces,
    tutorSessions,
    activityLogs,
    toast,
    showToast,
    enrollInItem,
    completeLesson,
    saveProjectSubmission,
    issueCertificate,
    saveWorkspace,
    deleteWorkspace,
    saveTutorSession,
    deleteTutorSession,
    updateProfile,
    toggleBookmarkResource,
    toggleSaveCourse,
    createCustomCourse,
    deleteCustomCourse,
    createCustomProject,
    deleteCustomProject,
    fetchAllUsersAdmin,
    updateUserRoleAdmin,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
