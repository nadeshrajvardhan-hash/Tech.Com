import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Globe,
  Lock,
  Menu,
  Moon,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Target,
  User,
  X,
  Zap,
} from 'lucide-react';
import { LEGACY_SPARSE_COURSE_IDS, useApp } from '../context/AppContext';
import {
  CLASSROOM_STAGES,
  apiRequest,
  type ClassroomExercise,
  type DiagramNode,
  type LanguageStyle,
  type LearningSessionState,
  type NotebookCell,
  type NotebookCellOutput,
  type NotebookFileEntry,
  type NotebookLanguage,
  type NotebookRecord,
  type RuntimeCapability,
  type TopicWorkspaceConfig,
  type VideoLearningAsset,
  type VisualLearningAsset,
  type WorkspaceMode,
} from '../lib/api';
import {
  LeftAiTeacherPanel,
  type ExternalTeacherRequest,
  type TeacherFeedItem,
} from '../components/classroom/LeftAiTeacherPanel';
import { RightWorkspacePanel } from '../components/classroom/RightWorkspacePanel';
import type { ExerciseGradeResult } from '../components/classroom/ClassroomExercisesView';
import { ThemeModeSwitch } from '../components/ThemeModeSwitch';
import type { Chapter, Course, Lesson } from '../types';

const PANEL_WIDTH_STORAGE_KEY = 'kestrel_classroom_left_width_pct';

function resolveShowcaseVisualUrl(course: Course): string {
  if (course.image) {
    return course.image;
  }
  const hay = `${course.category} ${course.technology} ${course.title}`.toLowerCase();
  if (hay.includes('sql') || hay.includes('warehouse') || hay.includes('big data') || hay.includes('database')) {
    return '/src/assets/images/visual_sql_joins_1796977591948.jpg';
  }
  if (hay.includes('deep learning') || hay.includes('neural')) {
    return '/src/assets/images/course_deep_learning_1797358101243.jpg';
  }
  if (hay.includes('ml') || hay.includes('nlp') || hay.includes('vision') || hay.includes('ai')) {
    return '/src/assets/images/visual_ml_pipeline_1796977594305.jpg';
  }
  if (hay.includes('security') || hay.includes('cyber') || hay.includes('hack')) {
    return '/src/assets/images/course_cybersecurity_1797358099663.jpg';
  }
  if (hay.includes('cloud') || hay.includes('devops') || hay.includes('linux')) {
    return '/src/assets/images/course_cloud_devops_1797358102274.jpg';
  }
  if (hay.includes('network') || hay.includes('protocol')) {
    return '/src/assets/images/course_networking_protocols_1797358104120.jpg';
  }
  if (hay.includes('embedded') || hay.includes('iot') || hay.includes('vlsi')) {
    return '/src/assets/images/course_embedded_hardware_1797358104453.jpg';
  }
  if (hay.includes('dsa') || hay.includes('algorithm') || hay.includes('data structures')) {
    return '/src/assets/images/visual_python_dsa_structures_1797242309095.jpg';
  }
  if (hay.includes('java')) {
    return '/src/assets/images/course_java_jvm_1797358101127.jpg';
  }
  return '/src/assets/images/visual_fastapi_architecture_1796977594222.jpg';
}

function buildShowcaseWorkspaceConfig(
  course: Course,
  chapter: Chapter | undefined,
  lesson: Lesson
): TopicWorkspaceConfig {
  const rawLang = lesson.exercise?.language || 'python';
  const language: NotebookLanguage =
    rawLang === 'sql' ||
    rawLang === 'javascript' ||
    rawLang === 'java' ||
    rawLang === 'cpp' ||
    rawLang === 'html' ||
    rawLang === 'css'
      ? rawLang
      : 'python';
  const visualUrl = resolveShowcaseVisualUrl(course);
  const skills = course.skills.length > 0 ? course.skills : [course.technology, course.category];

  const nodes: DiagramNode[] = skills.slice(0, 4).map((skill, idx) => ({
    id: `node-${idx + 1}`,
    label: skill,
    subtitle: `Core Skill ${idx + 1}`,
    role: `${course.category} Core Pillar`,
    details: `${skill} is a core engineering pillar inside ${course.title} (${course.category}). Click "Ask Teacher" to dive deeper into how ${skill} connects to ${lesson.title}.`,
    codeRef: idx === 0 ? lesson.exercise?.starterCode : undefined,
    x: 40 + idx * 185,
    y: 95,
    width: 165,
    height: 82,
    tone: idx === 0 ? 'primary' : idx === 1 ? 'accent' : idx === 2 ? 'secondary' : 'neutral',
  }));

  const edges = nodes.slice(0, -1).map((node, idx) => ({
    from: node.id,
    to: nodes[idx + 1].id,
    label: idx === 0 ? 'feeds into' : 'builds on',
  }));

  const starterCode =
    lesson.exercise?.starterCode?.trim() ||
    (language === 'javascript'
      ? `console.log("Exploring ${lesson.title}");`
      : language === 'sql'
      ? `SELECT '${lesson.title.replace(/'/g, "''")}' AS topic;`
      : `print("Exploring ${lesson.title}")`);

  const starterCells: NotebookCell[] = [
    {
      id: `md-${lesson.id}`,
      type: 'markdown',
      title: 'Topic Brief',
      content: `### ${lesson.title}\n${lesson.summary}\n\n**Branch:** ${course.category} · **Core Skills:** ${skills.join(', ')}`,
    },
    {
      id: `code-${lesson.id}`,
      type: 'code',
      title: `${course.technology} Starter Lab`,
      language,
      content: starterCode,
      executionCount: null,
      output: null,
    },
  ];

  const expectedOutputs = lesson.exercise?.expectedOutputContains || [];
  const codingExercise: ClassroomExercise = {
    id: `showcase-${lesson.id}-code`,
    topicId: lesson.id,
    type: language === 'sql' ? 'sql' : 'coding',
    title: lesson.exercise?.prompt ? `Hands-on Lab: ${lesson.title}` : `Practice ${lesson.title}`,
    instructions:
      lesson.exercise?.prompt ||
      `Run and verify the ${course.technology} starter snippet for ${lesson.title}.`,
    difficulty: course.difficulty,
    xpReward: lesson.xpReward || 100,
    language,
    starterCode,
    solutionCode: lesson.exercise?.solutionCode || starterCode,
    hints:
      lesson.exercise?.hint
        ? [lesson.exercise.hint]
        : [`Review the starter code carefully and ensure it runs cleanly without syntax errors.`],
    testCases:
      expectedOutputs.length > 0
        ? expectedOutputs.map((expected, idx) => ({
            id: `tc-${idx + 1}`,
            description: `Output includes "${expected}"`,
            expectedStdoutContains: expected,
          }))
        : [
            {
              id: 'tc-1',
              description: 'Code runs cleanly with zero errors',
            },
          ],
  };

  const mcqOptions = [
    `${skills[0]} — core pillar of ${course.title} (${course.category})`,
    'Unrelated legacy print formatting only',
    'Hardcoding static outputs without running logic',
    'Skipping complexity, testing, and verification',
  ];

  const conceptCheckExercise: ClassroomExercise = {
    id: `showcase-${lesson.id}-mcq`,
    topicId: lesson.id,
    type: 'mcq',
    title: `Concept Check: ${course.category} Core Skill`,
    instructions: `Which core engineering focus is central to "${lesson.title}" in ${course.title}?`,
    difficulty: course.difficulty,
    xpReward: 50,
    hints: [`Look at the core skills listed for ${course.title}: ${skills.join(', ')}.`],
    options: mcqOptions,
    correctOptionIndex: 0,
    explanation: `${skills[0]} is a foundational skill in ${course.title} (${course.category}).`,
  };

  return {
    topicId: lesson.id,
    subtopicId: null,
    courseId: course.slug,
    courseTitle: course.title,
    chapterTitle: chapter?.title || 'Core Skills Overview',
    topicTitle: lesson.title,
    subtopicTitle: null,
    preferredMode: 'visual',
    requiresCode: true,
    language,
    runtimeEnvironment:
      language === 'javascript'
        ? 'Node.js / JS Sandbox'
        : language === 'sql'
        ? 'SQLite 3 Engine'
        : language === 'java'
        ? 'JDK 17 Runtime'
        : 'Python 3 Runtime',
    requiredLibraries: skills.slice(0, 3),
    visuals: [
      {
        id: `vis-${lesson.id}`,
        title: lesson.title,
        caption: lesson.summary,
        imageUrl: visualUrl,
        alt: `${course.title} — ${lesson.title} concept illustration`,
        conceptFocus: `${course.category} · ${course.technology}`,
        highlights: skills.map((skill, idx) => ({
          label: skill,
          detail:
            course.learningOutcomes[idx] ||
            `Core ${course.category} skill applied inside ${course.title}.`,
        })),
        relatedStage: 1,
      },
    ],
    videos: [
      {
        id: `vid-${lesson.id}`,
        title: `${lesson.title} Walkthrough`,
        description: lesson.summary,
        durationSeconds: Math.max(180, (lesson.durationMinutes || 10) * 60),
        videoUrl: null,
        posterUrl: visualUrl,
        sourceLabel: `${course.category} · tech.com Guided Walkthrough`,
        captionsAvailable: true,
        chapters: (lesson.theory.length > 0 ? lesson.theory : [lesson.summary]).map(
          (paragraph, idx) => ({
            id: `cue-${idx + 1}`,
            timestamp: `0${idx}:00`,
            durationSec: 60,
            title:
              idx === 0
                ? 'Core Intuition'
                : idx === 1
                ? 'Key Architecture & Workflow'
                : `Deep Dive ${idx + 1}`,
            caption: paragraph.slice(0, 140),
            narration: paragraph,
            codeSnippet: idx === 0 ? starterCode : undefined,
            visualUrl,
          })
        ),
      },
    ],
    diagram: {
      id: `diag-${lesson.id}`,
      title: `${course.title} — Core Skill Flow`,
      diagramType: 'architecture',
      description: `Click any ${course.category} skill node below to ask your AI Teacher how it connects to ${lesson.title}.`,
      viewBoxWidth: Math.max(760, nodes.length * 195 + 60),
      viewBoxHeight: 270,
      nodes,
      edges,
    },
    starterCells,
    exercises: [codingExercise, conceptCheckExercise],
  };
}

export function LearnPlayerPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const {
    courses,
    curriculumLoaded,
    publishedCurriculum,
    enrollments,
    topicMastery,
    user,
    profile,
    theme,
    toggleTheme,
    toggleSaveCourse,
    completeLesson,
    recordMasteryEvent,
    showToast,
  } = useApp();

  const course = courses.find((c) => c.slug === courseId || c.id === courseId);
  const richCourse = publishedCurriculum.find(
    (c) => c.slug === course?.slug || c.id === course?.id
  );

  useEffect(() => {
    if (!curriculumLoaded || course || !courseId) return;
    if (LEGACY_SPARSE_COURSE_IDS.has(courseId)) {
      const targetCourse =
        courses.find(
          (c) => c.slug === 'python-programming-masterclass' || c.id === 'python-masterclass'
        ) || courses[0];
      const firstLessonId = targetCourse?.chapters[0]?.lessons[0]?.id || 'pyg-01-01';
      if (targetCourse) {
        navigate(`/learn/${targetCourse.slug}/${firstLessonId}`, { replace: true });
      }
    }
  }, [curriculumLoaded, course, courseId, courses, navigate]);

  const allLessons = useMemo(
    () => (course ? course.chapters.flatMap((ch) => ch.lessons) : []),
    [course]
  );
  const currentIdx = allLessons.findIndex((l) => l.id === lessonId);
  const resolvedIdx = currentIdx >= 0 ? currentIdx : allLessons.length > 0 ? 0 : -1;
  const lesson = resolvedIdx >= 0 ? allLessons[resolvedIdx] : undefined;

  useEffect(() => {
    if (course && allLessons.length > 0 && lessonId && currentIdx === -1) {
      navigate(`/learn/${course.slug}/${allLessons[0].id}`, { replace: true });
    }
  }, [course, allLessons, lessonId, currentIdx, navigate]);

  const currentChapter = useMemo(
    () =>
      course?.chapters.find((ch) => ch.lessons.some((l) => l.id === lesson?.id)) ||
      course?.chapters[0],
    [course, lesson]
  );

  const richChapter = richCourse?.chapters.find((ch) => ch.id === currentChapter?.id);
  const richTopic = richChapter?.topics.find(
    (t) => t.id === lesson?.id || t.slug === lesson?.id
  );
  const effectiveTopicId = richTopic?.id || lesson?.id || '';

  const enrollment = enrollments.find(
    (e) => e.itemType === 'course' && e.itemId === course?.slug
  );
  const completedLessons = enrollment?.completedLessons ?? [];
  const currentMastery = topicMastery.find((m) => m.topicId === effectiveTopicId) || null;

  // Collapsible Course Outline Drawer (overlay — never replaces Left AI Teacher)
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [strictLockMode, setStrictLockMode] = useState(false);
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string | null>(null);

  // Two-Panel Resizable Split State (LEFT 40% AI Teacher | RIGHT 60% Interactive Workspace)
  const [leftWidthPct, setLeftWidthPct] = useState<number>(() => {
    try {
      const saved = Number(window.sessionStorage.getItem(PANEL_WIDTH_STORAGE_KEY));
      if (saved >= 26 && saved <= 58) return saved;
    } catch {
      // ignore
    }
    return 40;
  });
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'teacher' | 'workspace' | 'code_lab'>('teacher');
  const [activeRailPanel, setActiveRailPanel] = useState<
    null | 'progress' | 'notes' | 'language' | 'settings'
  >(null);
  const [lessonNotes, setLessonNotes] = useState('');
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const railRef = useRef<HTMLDivElement>(null);

  // Left AI Teacher Progressive Session State
  const [currentStage, setCurrentStage] = useState(1);
  const [completedStages, setCompletedStages] = useState<number[]>([]);
  const [subtopicProgressMap, setSubtopicProgressMap] = useState<Record<string, number>>({});
  const [paused, setPaused] = useState(false);
  const [languageStyle, setLanguageStyle] = useState<LanguageStyle>('standard');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [externalTeacherReq, setExternalTeacherReq] = useState<ExternalTeacherRequest | null>(null);
  const [restoredFeed, setRestoredFeed] = useState<TeacherFeedItem[] | null>(null);
  const latestFeedRef = useRef<TeacherFeedItem[]>([]);
  const sessionLoadedRef = useRef(false);
  const lastNotebookTopicRef = useRef<string>('');
  const lastSubtopicRef = useRef<string | null>(null);
  const forceFreshSubtopicRef = useRef(false);

  // Right Interactive Workspace & Persistent Notebook State
  const [workspace, setWorkspace] = useState<TopicWorkspaceConfig | null>(null);
  const [runtimes, setRuntimes] = useState<RuntimeCapability[]>([]);
  const [activeWorkspaceMode, setActiveWorkspaceMode] = useState<WorkspaceMode>('visual');
  const [notebook, setNotebook] = useState<NotebookRecord | null>(null);
  const [files, setFiles] = useState<NotebookFileEntry[]>([]);
  const [loadingNotebook, setLoadingNotebook] = useState(false);
  const [runningCellId, setRunningCellId] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [savingNotebook, setSavingNotebook] = useState(false);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [activeCellId, setActiveCellId] = useState<string | null>(null);

  // Exercise Submission History
  const [submissions, setSubmissions] = useState<
    Array<{
      id: string;
      exerciseId: string;
      exerciseType: string;
      passed: boolean;
      score: number;
      feedback: string;
      createdAt: string;
    }>
  >([]);

  const passedExerciseIds = useMemo(
    () => new Set(submissions.filter((s) => s.passed).map((s) => s.exerciseId)),
    [submissions]
  );

  const activeSubtopic = useMemo(
    () => richTopic?.subtopics.find((s) => s.id === selectedSubtopicId) || null,
    [richTopic, selectedSubtopicId]
  );

  const subtopicKey = selectedSubtopicId || 'overview';
  const sessionKey =
    course && effectiveTopicId ? `sess_${course.slug}_${effectiveTopicId}_${subtopicKey}` : '';
  const notesStorageKey =
    course && effectiveTopicId ? `kestrel_notes_${course.slug}_${effectiveTopicId}` : '';
  const subtopicProgressStorageKey = course
    ? `kestrel_subtopic_progress_${course.slug}`
    : '';

  // Load persisted per-subtopic progress map for this course
  useEffect(() => {
    if (!subtopicProgressStorageKey) return;
    try {
      const raw = window.localStorage.getItem(subtopicProgressStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === 'object') {
          setSubtopicProgressMap(parsed);
          return;
        }
      }
    } catch {
      // ignore storage parse issues
    }
    setSubtopicProgressMap({});
  }, [subtopicProgressStorageKey]);

  // Persist active subtopic's live progress percentage for this specific topic
  useEffect(() => {
    if (!effectiveTopicId || !subtopicProgressStorageKey) return;
    const pct = Math.round((completedStages.length / CLASSROOM_STAGES.length) * 100);
    const entryKey = `${effectiveTopicId}::${subtopicKey}`;
    setSubtopicProgressMap((prev) => {
      if (prev[entryKey] === pct) return prev;
      const next = { ...prev, [entryKey]: pct };
      try {
        window.localStorage.setItem(subtopicProgressStorageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, [effectiveTopicId, subtopicKey, completedStages, subtopicProgressStorageKey]);

  // Switch subtopic and explicitly reset active progress to 0% so progress counts cleanly for the newly entered subtopic
  const handleSelectSubtopic = useCallback(
    (nextSubtopicId: string | null, targetTopicIdOverride?: string) => {
      forceFreshSubtopicRef.current = true;
      setCurrentStage(1);
      setCompletedStages([]);
      setPaused(false);
      setRestoredFeed(null);
      latestFeedRef.current = [];
      const resolvedTopicId = targetTopicIdOverride || effectiveTopicId;
      if (resolvedTopicId) {
        const targetKey = `${resolvedTopicId}::${nextSubtopicId || 'overview'}`;
        setSubtopicProgressMap((prev) => {
          const next = { ...prev, [targetKey]: 0 };
          if (subtopicProgressStorageKey) {
            try {
              window.localStorage.setItem(subtopicProgressStorageKey, JSON.stringify(next));
            } catch {
              // ignore
            }
          }
          return next;
        });
      }
      setSelectedSubtopicId(nextSubtopicId);
    },
    [effectiveTopicId, subtopicProgressStorageKey]
  );

  // Load persisted personal notes for this lesson
  useEffect(() => {
    if (!notesStorageKey) return;
    try {
      setLessonNotes(window.localStorage.getItem(notesStorageKey) || '');
    } catch {
      setLessonNotes('');
    }
  }, [notesStorageKey]);

  const handleNotesChange = (val: string) => {
    setLessonNotes(val);
    if (!notesStorageKey) return;
    try {
      window.localStorage.setItem(notesStorageKey, val);
    } catch {
      // ignore quota errors
    }
  };

  // Close right utility rail popovers on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (railRef.current && !railRef.current.contains(e.target as Node)) {
        setActiveRailPanel(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Drag-to-resize Left / Right panels smoothly
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
      const clamped = Math.max(26, Math.min(58, pct));
      setLeftWidthPct(clamped);
      try {
        window.sessionStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(clamped));
      } catch {
        // ignore
      }
    };
    const onUp = () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Load Topic Workspace, Persistent Notebook, Exercises & Saved Learning Session
  useEffect(() => {
    if (!course || !effectiveTopicId) return;
    let cancelled = false;

    if (currentChapter) {
      setExpandedChapters((prev) => ({ ...prev, [currentChapter.id]: true }));
    }
    if (lesson) {
      setExpandedTopics((prev) => ({ ...prev, [lesson.id]: true }));
    }

    const loadClassroom = async () => {
      const sameTopicSubtopicSwitch =
        lastNotebookTopicRef.current === effectiveTopicId && Boolean(notebook);
      const subtopicChanged = lastSubtopicRef.current !== selectedSubtopicId;
      lastSubtopicRef.current = selectedSubtopicId;

      // Always reset active stage progress to 0% immediately when entering another subtopic or switching topics
      if (sameTopicSubtopicSwitch && subtopicChanged) {
        setCurrentStage(1);
        setCompletedStages([]);
        setPaused(false);
        setRestoredFeed(null);
        latestFeedRef.current = [];
        sessionLoadedRef.current = false;
      } else if (!sameTopicSubtopicSwitch) {
        setCurrentStage(1);
        setCompletedStages([]);
        setPaused(false);
        setRestoredFeed(null);
        latestFeedRef.current = [];
        setLoadingNotebook(true);
        sessionLoadedRef.current = false;
      }
      setHighlightedCellIndex(null);
      try {
        const subQuery = selectedSubtopicId
          ? `?subtopicId=${encodeURIComponent(selectedSubtopicId)}`
          : '';
        const isPublishedDbTopic = Boolean(richTopic);
        const fallbackWorkspace = lesson
          ? buildShowcaseWorkspaceConfig(course, currentChapter, lesson)
          : null;

        const [wsRes, exRes, runtimesRes, nbRes, sessRes] = await Promise.all([
          isPublishedDbTopic
            ? apiRequest<{ workspace: TopicWorkspaceConfig; runtimes: RuntimeCapability[] }>(
                `/api/learning/topic/${encodeURIComponent(effectiveTopicId)}/workspace${subQuery}`
              ).catch(() => null)
            : Promise.resolve(null),
          isPublishedDbTopic
            ? apiRequest<{
                exercises: ClassroomExercise[];
                submissions: typeof submissions;
              }>(
                `/api/learning/topic/${encodeURIComponent(effectiveTopicId)}/exercises${subQuery}`
              ).catch(() => null)
            : Promise.resolve(null),
          isPublishedDbTopic
            ? Promise.resolve(null)
            : apiRequest<{ runtimes: RuntimeCapability[] }>('/api/runtimes').catch(() => null),
          sameTopicSubtopicSwitch
            ? Promise.resolve(null)
            : apiRequest<{ notebook: NotebookRecord; files: NotebookFileEntry[] }>('/api/notebooks', {
                method: 'POST',
                body: {
                  courseId: course.slug,
                  topicId: effectiveTopicId,
                  subtopicId: selectedSubtopicId || undefined,
                  ...(fallbackWorkspace && !isPublishedDbTopic
                    ? {
                        title: `${fallbackWorkspace.topicTitle} Notebook`,
                        language: fallbackWorkspace.language,
                        cells: fallbackWorkspace.starterCells,
                      }
                    : {}),
                },
              }).catch(() => null),
          !sameTopicSubtopicSwitch && sessionKey
            ? apiRequest<{ session: LearningSessionState }>(
                `/api/learning/session/${encodeURIComponent(sessionKey)}`
              ).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (cancelled) return;

        if (wsRes) {
          setWorkspace(wsRes.workspace);
          setRuntimes(wsRes.runtimes);
          if (!sessRes?.session || sameTopicSubtopicSwitch) {
            setActiveWorkspaceMode('visual');
          }
        } else if (fallbackWorkspace) {
          setWorkspace(fallbackWorkspace);
          if (runtimesRes?.runtimes) {
            setRuntimes(runtimesRes.runtimes);
          }
          if (!sessRes?.session || sameTopicSubtopicSwitch) {
            setActiveWorkspaceMode('visual');
          }
        }
        if (exRes) {
          setSubmissions(exRes.submissions || []);
        } else if (!isPublishedDbTopic) {
          setSubmissions([]);
        }
        if (nbRes) {
          lastNotebookTopicRef.current = effectiveTopicId;
          setNotebook(nbRes.notebook);
          setFiles(nbRes.files || []);
          const firstCodeCell = nbRes.notebook.cells.find((c) => c.type === 'code');
          setActiveCellId(firstCodeCell?.id || nbRes.notebook.cells[0]?.id || null);
        }
        const shouldForceFresh = forceFreshSubtopicRef.current;
        forceFreshSubtopicRef.current = false;

        if ((sameTopicSubtopicSwitch && subtopicChanged) || shouldForceFresh) {
          // Entering a new subtopic starts fresh at 0% so progress counts cleanly for this subtopic
          setCurrentStage(1);
          setCompletedStages([]);
          setPaused(false);
          setRestoredFeed(null);
          latestFeedRef.current = [];
          sessionLoadedRef.current = true;
        } else if (!sameTopicSubtopicSwitch) {
          if (sessRes?.session) {
            const s = sessRes.session;
            setActiveWorkspaceMode(s.activeWorkspaceMode);
            setCurrentStage(s.currentTeachingStage);
            setCompletedStages(s.completedStages || []);
            setPaused(s.paused);
            setLanguageStyle(s.languageStyle);
            setLevel(s.level);
            const savedFeed = (s.feed as TeacherFeedItem[] | undefined) || [];
            setRestoredFeed(savedFeed.length > 0 ? savedFeed : null);
            latestFeedRef.current = savedFeed;
          } else {
            setCurrentStage(1);
            setCompletedStages([]);
            setPaused(false);
            setRestoredFeed(null);
            latestFeedRef.current = [];
          }
          sessionLoadedRef.current = true;
        }
      } finally {
        if (!cancelled) setLoadingNotebook(false);
      }
    };

    loadClassroom();
    return () => {
      cancelled = true;
    };
  }, [course?.slug, effectiveTopicId, selectedSubtopicId, Boolean(richTopic)]);

  // Persist session preferences & conversation feed smoothly (debounced)
  const saveSessionNow = useCallback(
    (feedOverride?: TeacherFeedItem[]) => {
      if (!sessionKey || !course || !effectiveTopicId || !sessionLoadedRef.current) return;
      apiRequest(`/api/learning/session/${encodeURIComponent(sessionKey)}`, {
        method: 'PUT',
        body: {
          courseId: course.slug,
          topicId: effectiveTopicId,
          subtopicId: selectedSubtopicId,
          leftWidthPercent: leftWidthPct,
          leftCollapsed,
          activeWorkspaceMode,
          currentTeachingStage: currentStage,
          completedStages,
          paused,
          languageStyle,
          level,
          feed: (feedOverride ?? latestFeedRef.current).slice(-35),
        },
      }).catch(() => {});
    },
    [
      sessionKey,
      course,
      effectiveTopicId,
      selectedSubtopicId,
      leftWidthPct,
      leftCollapsed,
      activeWorkspaceMode,
      currentStage,
      completedStages,
      paused,
      languageStyle,
      level,
    ]
  );

  useEffect(() => {
    if (!sessionLoadedRef.current) return;
    const timer = window.setTimeout(() => {
      saveSessionNow();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [saveSessionNow]);

  // Track lesson view (never grants mastery merely for viewing!)
  useEffect(() => {
    if (user && course && effectiveTopicId) {
      recordMasteryEvent({
        courseId: course.id,
        topicId: effectiveTopicId,
        subtopicId: selectedSubtopicId || undefined,
        eventType: 'view',
      });
    }
  }, [user, course?.id, effectiveTopicId, selectedSubtopicId, recordMasteryEvent]);

  // Trigger a contextual request to the LEFT AI Teacher from any RIGHT Workspace interaction
  const dispatchToLeftTeacher = useCallback(
    (req: Omit<ExternalTeacherRequest, 'id'>) => {
      setLeftCollapsed(false);
      setMobileTab('teacher');
      setExternalTeacherReq({ ...req, id: Date.now() });
    },
    []
  );

  // Notebook Handlers
  const handleRunCell = async (cell: NotebookCell) => {
    if (!notebook || runningCellId) return;
    setRunningCellId(cell.id);
    setActiveCellId(cell.id);
    try {
      const res = await apiRequest<{
        cellId: string;
        output: NotebookCellOutput;
        executionHistory: NotebookRecord['executionHistory'];
        files: NotebookFileEntry[];
      }>(`/api/notebooks/${notebook.id}/execute`, {
        method: 'POST',
        body: {
          cellId: cell.id,
          language: cell.language || notebook.language,
          code: cell.content,
        },
      });
      setNotebook((prev) =>
        prev
          ? {
              ...prev,
              cells: prev.cells.map((c) =>
                c.id === cell.id
                  ? { ...c, executionCount: res.output.executionCount, output: res.output }
                  : c
              ),
              executionHistory: res.executionHistory,
            }
          : prev
      );
      setFiles(res.files || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Execution failed', 'error');
    } finally {
      setRunningCellId(null);
    }
  };

  const handleRunAll = async () => {
    if (!notebook || runningAll) return;
    setRunningAll(true);
    try {
      const res = await apiRequest<{
        cells: NotebookCell[];
        executionHistory: NotebookRecord['executionHistory'];
        files: NotebookFileEntry[];
      }>(`/api/notebooks/${notebook.id}/execute-all`, {
        method: 'POST',
        body: { cells: notebook.cells, language: notebook.language },
      });
      setNotebook((prev) =>
        prev
          ? { ...prev, cells: res.cells, executionHistory: res.executionHistory }
          : prev
      );
      setFiles(res.files || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Run All failed', 'error');
    } finally {
      setRunningAll(false);
    }
  };

  const handleStopExecution = async () => {
    if (!notebook) return;
    await apiRequest(`/api/notebooks/${notebook.id}/stop`, { method: 'POST' }).catch(() => {});
    setRunningCellId(null);
    setRunningAll(false);
    showToast('Runtime execution stopped.', 'info');
  };

  const handleRestartRuntime = async () => {
    if (!notebook) return;
    try {
      const res = await apiRequest<{ cells: NotebookCell[] }>(
        `/api/notebooks/${notebook.id}/restart`,
        { method: 'POST' }
      );
      setNotebook((prev) => (prev ? { ...prev, cells: res.cells } : prev));
      showToast('Notebook runtime reset cleanly.', 'success');
    } catch {
      showToast('Unable to reset runtime.', 'error');
    }
  };

  const handleSaveNotebook = async () => {
    if (!notebook || savingNotebook) return;
    setSavingNotebook(true);
    try {
      await apiRequest(`/api/notebooks/${notebook.id}`, {
        method: 'PUT',
        body: { title: notebook.title, language: notebook.language, cells: notebook.cells },
      });
      showToast('Notebook saved.', 'success');
    } catch {
      showToast('Unable to save notebook.', 'error');
    } finally {
      setSavingNotebook(false);
    }
  };

  const handleChangeLanguage = async (lang: NotebookLanguage) => {
    if (!notebook) return;
    const updatedCells = notebook.cells.map((c) =>
      c.type === 'code' ? { ...c, language: lang } : c
    );
    setNotebook({ ...notebook, language: lang, cells: updatedCells });
    await apiRequest(`/api/notebooks/${notebook.id}`, {
      method: 'PUT',
      body: { title: notebook.title, language: lang, cells: updatedCells },
    }).catch(() => {});
  };

  const handleUploadFile = async (name: string, content: string) => {
    if (!notebook) return;
    try {
      const res = await apiRequest<{ files: NotebookFileEntry[] }>(
        `/api/notebooks/${notebook.id}/files`,
        { method: 'POST', body: { name, content } }
      );
      setFiles(res.files);
      showToast(`Uploaded ${name} to session workspace.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleDeleteFile = async (name: string) => {
    if (!notebook) return;
    try {
      const res = await apiRequest<{ files: NotebookFileEntry[] }>(
        `/api/notebooks/${notebook.id}/files/${encodeURIComponent(name)}`,
        { method: 'DELETE' }
      );
      setFiles(res.files);
    } catch {
      showToast('Unable to delete file.', 'error');
    }
  };

  // Inject snippet from Left AI Teacher or Visual/Diagram into Right Code Lab without wiping notebook
  const handleTryCodeInLab = (codeSnippet: string) => {
    setActiveWorkspaceMode('code_lab');
    setMobileTab('code_lab');
    if (!notebook) return;
    const newCell: NotebookCell = {
      id: `cell-ai-${Date.now().toString(36)}`,
      type: 'code',
      title: 'Synced Example from AI Teacher',
      language: notebook.language,
      content: codeSnippet.trim(),
      executionCount: null,
      output: null,
    };
    const nextCells = [...notebook.cells, newCell];
    setNotebook({ ...notebook, cells: nextCells });
    setActiveCellId(newCell.id);
    setHighlightedCellIndex(nextCells.length - 1);
  };

  // Exercise evaluation callback -> records adaptive mastery + updates Firestore lesson completion
  const handleExerciseEvaluated = async (
    exercise: ClassroomExercise,
    result: ExerciseGradeResult
  ) => {
    setSubmissions((prev) => [
      {
        id: `local-${Date.now()}`,
        exerciseId: exercise.id,
        exerciseType: exercise.type,
        passed: result.passed,
        score: result.score,
        feedback: result.feedback,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    if (user && course && effectiveTopicId) {
      try {
        await recordMasteryEvent({
          courseId: course.id,
          topicId: effectiveTopicId,
          subtopicId: selectedSubtopicId || undefined,
          eventType: exercise.type === 'mcq' ? 'knowledge_check' : 'exercise_attempt',
          passed: result.passed,
          knowledgeCheckScore: exercise.type === 'mcq' ? result.score : undefined,
          feedback: result.feedback,
          errorSummary: result.executionOutput?.stderr || undefined,
        });

        if (result.passed && lesson) {
          await completeLesson(
            course.slug,
            lesson.id,
            allLessons.length,
            lesson.xpReward,
            lesson.durationMinutes
          );
        }
      } catch (err) {
        console.error('Failed to sync exercise progress:', err);
      }
    }

    if (result.passed) {
      showToast(`Exercise passed! +${exercise.xpReward} XP`, 'success');
    }
  };

  if ((!course || !lesson) && !curriculumLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-white dark:bg-[#050505]">
        <div className="w-8 h-8 border-2 border-[#B91C1C] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm text-neutral-600 dark:text-neutral-400">Loading interactive classroom...</p>
      </div>
    );
  }

  if (!course || !lesson) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <h1 className="font-display text-2xl font-bold mb-3">Lesson not found</h1>
        <Link to="/courses" className="text-emerald-600 font-semibold">
          Return to Courses
        </Link>
      </div>
    );
  }

  const prevLesson = resolvedIdx > 0 ? allLessons[resolvedIdx - 1] : null;
  const nextLesson =
    resolvedIdx >= 0 && resolvedIdx < allLessons.length - 1
      ? allLessons[resolvedIdx + 1]
      : null;

  const isLessonUnlocked = (idx: number) => {
    if (!strictLockMode || idx <= 0) return true;
    const prev = allLessons[idx - 1];
    return completedLessons.includes(prev.id);
  };

  const coursePct =
    allLessons.length > 0
      ? Math.round((completedLessons.length / allLessons.length) * 100)
      : 0;

  const lessonStagePct = Math.round(
    (completedStages.length / CLASSROOM_STAGES.length) * 100
  );
  const subtopicRemainingPct = Math.max(0, 100 - lessonStagePct);
  const subtopicRemainingStages = Math.max(0, CLASSROOM_STAGES.length - completedStages.length);

  const subtopicProgressItems = (richTopic?.subtopics || []).map((sub) => {
    const isActive = selectedSubtopicId === sub.id;
    const pct = isActive
      ? lessonStagePct
      : subtopicProgressMap[`${effectiveTopicId}::${sub.id}`] ?? 0;
    return {
      id: sub.id,
      title: sub.title,
      pct,
      isActive,
    };
  });

  const specificTopicPct =
    subtopicProgressItems.length > 0
      ? Math.round(
          subtopicProgressItems.reduce((sum, item) => sum + item.pct, 0) /
            subtopicProgressItems.length
        )
      : lessonStagePct;
  const specificTopicRemainingPct = Math.max(0, 100 - specificTopicPct);

  const ringRadius = 17;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - lessonStagePct / 100);

  const activeCell =
    notebook?.cells.find((c) => c.id === activeCellId && c.type === 'code') ||
    notebook?.cells.find((c) => c.type === 'code') ||
    null;

  const learningObjectivesList = richTopic?.learningObjectives?.length
    ? richTopic.learningObjectives
    : [lesson.summary];

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-white dark:bg-[#050505] text-black dark:text-white">
      {/* MOBILE COMPACT HEADER & TAB SWITCHER (Desktop uses sleek integrated panel headers + right utility rail) */}
      <div className="lg:hidden px-3 py-2 bg-white dark:bg-[#050505] border-b border-neutral-200 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to={`/courses/${course.slug}`}
            aria-label="Back to tutorial"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <button
            type="button"
            onClick={() => setOutlineOpen(true)}
            aria-label="Open course outline"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {activeSubtopic ? activeSubtopic.title : lesson.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums text-[#991B1B] dark:text-[#F87171]">
              <Zap className="w-3 h-3" />
              {(profile?.xp ?? 0).toLocaleString()}
            </span>
          )}
          <span className="font-mono text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {lessonStagePct}%
          </span>
          <ThemeModeSwitch variant="compact" />
        </div>
      </div>

      <div className="lg:hidden px-3 py-1.5 bg-white dark:bg-[#050505] border-b border-neutral-200 dark:border-white/10 flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('teacher')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg ${
            mobileTab === 'teacher'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06]'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          AI Teacher
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('workspace')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg ${
            mobileTab !== 'teacher'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06]'
          }`}
        >
          Workspace
        </button>
      </div>

      {/* MAIN TWO-PANEL CLASSROOM STAGE + SLIM RIGHT UTILITY RAIL */}
      <div
        ref={splitContainerRef}
        className="flex-1 flex min-h-0 overflow-hidden relative"
      >
        {/* LEFT PANEL — EXCLUSIVELY AI TEACHER & EXPLANATIONS */}
        <div
          style={
            !leftCollapsed
              ? {
                  width: undefined,
                  flexBasis: `${leftWidthPct}%`,
                }
              : undefined
          }
          className={`${
            leftCollapsed ? 'hidden' : 'flex'
          } ${
            mobileTab === 'teacher' ? 'w-full lg:w-auto' : 'hidden lg:flex'
          } flex-col min-w-0 h-full lg:shrink-0 border-r border-slate-200/80 dark:border-white/[0.06]`}
        >
          <LeftAiTeacherPanel
            sessionId={sessionKey}
            courseId={course.slug}
            courseSlug={course.slug}
            courseTitle={course.title}
            chapterId={currentChapter?.id || 'ch-1'}
            chapterTitle={currentChapter?.title || 'Chapter'}
            topicId={effectiveTopicId}
            topicTitle={richTopic?.title || lesson.title}
            topicSummary={richTopic?.summary || lesson.summary}
            topicDescription={richTopic?.description || lesson.theory.join('\n\n')}
            learningObjectives={learningObjectivesList}
            subtopics={richTopic?.subtopics || []}
            activeSubtopic={activeSubtopic}
            onSelectSubtopic={handleSelectSubtopic}
            richTopic={richTopic}
            mastery={currentMastery}
            currentStage={currentStage}
            completedStages={completedStages}
            paused={paused}
            languageStyle={languageStyle}
            level={level}
            restoredFeed={restoredFeed}
            onFeedChange={(nextFeed) => {
              latestFeedRef.current = nextFeed;
              saveSessionNow(nextFeed);
            }}
            onStageChange={(stage, markCompleted) => {
              setCurrentStage(stage);
              if (markCompleted) {
                setCompletedStages((prev) =>
                  prev.includes(markCompleted) ? prev : [...prev, markCompleted]
                );
              }
            }}
            onMarkStageComplete={(stage) => {
              const nextCompleted = completedStages.includes(stage)
                ? completedStages
                : [...completedStages, stage];
              setCompletedStages(nextCompleted);
              if (effectiveTopicId && subtopicProgressStorageKey) {
                const entryKey = `${effectiveTopicId}::${subtopicKey}`;
                const nextPct = Math.round(
                  (nextCompleted.length / CLASSROOM_STAGES.length) * 100
                );
                setSubtopicProgressMap((prev) => {
                  const next = { ...prev, [entryKey]: nextPct };
                  try {
                    window.localStorage.setItem(subtopicProgressStorageKey, JSON.stringify(next));
                  } catch {
                    // ignore
                  }
                  return next;
                });
              }
            }}
            onKnowledgeCheckAnswered={(stage) => {
              if (user && course && effectiveTopicId) {
                recordMasteryEvent({
                  courseId: course.id,
                  topicId: effectiveTopicId,
                  subtopicId: selectedSubtopicId || undefined,
                  eventType: 'knowledge_check',
                  passed: true,
                  knowledgeCheckScore: 85,
                  feedback: `Completed Stage ${stage} interactive knowledge check.`,
                });
              }
            }}
            onPausedChange={setPaused}
            onLanguageStyleChange={setLanguageStyle}
            onLevelChange={setLevel}
            onOpenOutline={() => setOutlineOpen(true)}
            activeCellCode={activeCell?.content}
            lastConsoleOutput={activeCell?.output?.stdout}
            lastConsoleError={activeCell?.output?.stderr}
            externalRequest={externalTeacherReq}
            onWorkspaceSync={(sync) => {
              setActiveWorkspaceMode(sync.recommendedMode);
              if (typeof sync.highlightCellIndex === 'number') {
                setHighlightedCellIndex(sync.highlightCellIndex);
              }
            }}
            onTryCodeInLab={handleTryCodeInLab}
            hasNextConcept={Boolean(nextLesson)}
            onNextConcept={() => {
              if (nextLesson) {
                setSelectedSubtopicId(null);
                navigate(`/learn/${course.slug}/${nextLesson.id}`);
              }
            }}
          />
        </div>

        {/* SUBTLE DRAGGABLE VERTICAL RESIZER (Desktop Only) */}
        {!leftCollapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize AI Teacher and Workspace panels"
            title="Drag to resize · Double-click to reset"
            onMouseDown={() => {
              draggingRef.current = true;
              document.body.style.cursor = 'col-resize';
              document.body.style.userSelect = 'none';
            }}
            onDoubleClick={() => {
              setLeftWidthPct(40);
              try {
                window.sessionStorage.setItem(PANEL_WIDTH_STORAGE_KEY, '40');
              } catch {
                // ignore
              }
            }}
            className="hidden lg:flex w-1 cursor-col-resize bg-transparent hover:bg-emerald-500/40 transition-colors items-center justify-center shrink-0"
          />
        )}

        {/* RIGHT PANEL — EXCLUSIVELY INTERACTIVE LEARNING WORKSPACE */}
        <div
          className={`${
            mobileTab === 'teacher' ? 'hidden lg:flex' : 'flex'
          } flex-1 flex-col min-w-0 h-full overflow-hidden`}
        >
          <RightWorkspacePanel
            workspace={workspace}
            activeMode={activeWorkspaceMode}
            onSelectMode={(mode) => {
              setActiveWorkspaceMode(mode);
              if (mode === 'code_lab') setMobileTab('code_lab');
              else if (mobileTab !== 'teacher') setMobileTab('workspace');
            }}
            leftCollapsed={leftCollapsed}
            onShowTeacher={() => setLeftCollapsed(false)}
            notebook={notebook}
            runtimes={runtimes}
            files={files}
            loadingNotebook={loadingNotebook}
            runningCellId={runningCellId}
            runningAll={runningAll}
            savingNotebook={savingNotebook}
            highlightedCellIndex={highlightedCellIndex}
            activeCellId={activeCellId}
            onSelectActiveCell={setActiveCellId}
            onChangeCells={(cells) =>
              setNotebook((prev) => (prev ? { ...prev, cells } : prev))
            }
            onChangeLanguage={handleChangeLanguage}
            onRunCell={handleRunCell}
            onRunAll={handleRunAll}
            onStopExecution={handleStopExecution}
            onRestartRuntime={handleRestartRuntime}
            onSaveNotebook={handleSaveNotebook}
            onUploadFile={handleUploadFile}
            onDeleteFile={handleDeleteFile}
            onTryCodeInLab={handleTryCodeInLab}
            onAskTeacherAboutVisual={(visual: VisualLearningAsset) =>
              dispatchToLeftTeacher({
                mode: 'explain_simply',
                title: `Explain Visual: ${visual.title}`,
                prompt: `Please explain the visual diagram "${visual.title}" (${visual.conceptFocus}) currently shown in my right workspace. Caption: ${visual.caption}`,
              })
            }
            onAskTeacherAboutVideo={(video: VideoLearningAsset, chapterTitle?: string) =>
              dispatchToLeftTeacher({
                mode: 'explain_simply',
                title: `Explain Video: ${chapterTitle || video.title}`,
                prompt: `Please explain the video lesson "${video.title}"${
                  chapterTitle ? ` focusing on chapter "${chapterTitle}"` : ''
                } and summarize the key takeaways before I practice in the Code Lab.`,
              })
            }
            onAskTeacherAboutNode={(node: DiagramNode, diagramTitle: string) =>
              dispatchToLeftTeacher({
                mode: 'ask_anything',
                title: `Explain Diagram Element: ${node.label}`,
                prompt: `In the interactive diagram "${diagramTitle}", I clicked on "${node.label}" (${node.role}). Explain its exact role, how it interacts with adjacent components, and give a short example.`,
                code: node.codeRef,
              })
            }
            onAskTeacherExplainCode={(code, stderr, stdout) =>
              dispatchToLeftTeacher({
                mode: 'explain_code',
                title: stderr ? 'Debug Code Error' : 'Explain Code Cell',
                prompt: stderr
                  ? 'Help me understand and fix the runtime error from my right workspace code cell.'
                  : 'Walk me through this code cell from my right workspace line by line and explain its output.',
                code,
                consoleError: stderr || stdout,
              })
            }
            onAskTeacherHint={(exercise, code, stderr) =>
              dispatchToLeftTeacher({
                mode: 'give_hints',
                title: `Hint for: ${exercise.title}`,
                prompt: `Give me a progressive hint for the exercise "${exercise.title}": ${exercise.instructions}. Do not spoil the full solution immediately.`,
                code,
                consoleError: stderr,
              })
            }
            passedExerciseIds={passedExerciseIds}
            submissions={submissions}
            onExerciseEvaluated={handleExerciseEvaluated}
            completedStages={completedStages}
            activeSubtopicLabel={activeSubtopic?.title || null}
            topicPct={specificTopicPct}
            subtopicProgressItems={subtopicProgressItems}
            onSelectSubtopic={(subId) => handleSelectSubtopic(subId)}
            mastery={currentMastery}
            hasPrevLesson={Boolean(prevLesson)}
            hasNextLesson={Boolean(nextLesson)}
            onPrevLesson={() => {
              if (prevLesson) {
                setSelectedSubtopicId(null);
                navigate(`/learn/${course.slug}/${prevLesson.id}`);
              }
            }}
            onNextLesson={() => {
              if (nextLesson) {
                setSelectedSubtopicId(null);
                navigate(`/learn/${course.slug}/${nextLesson.id}`);
              }
            }}
          />
        </div>

        {/* SLIM RIGHT-EDGE UTILITY RAIL (Desktop Only — Directly inspired by minimalist DataCamp reference) */}
        <aside
          ref={railRef}
          aria-label="Classroom utilities"
          className="hidden lg:flex w-[68px] shrink-0 flex-col items-center justify-between py-4 bg-white dark:bg-[#050505] border-l border-neutral-200 dark:border-white/10 relative z-30"
        >
          {/* Top: Collapse/Expand Left Panel */}
          <button
            type="button"
            onClick={() => setLeftCollapsed((c) => !c)}
            title={leftCollapsed ? 'Show AI Teacher Panel' : 'Expand Learning Workspace'}
            aria-label={leftCollapsed ? 'Show AI Teacher Panel' : 'Expand Learning Workspace'}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            {leftCollapsed ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          {/* Center: Live XP Counter + Circular Progress Ring + Lesson Notes */}
          <div className="flex flex-col items-center gap-5">
            {user && (
              <Link
                to="/dashboard"
                title={`Your total XP on tech.com: ${(profile?.xp ?? 0).toLocaleString()} XP`}
                className="group flex flex-col items-center gap-1 focus:outline-none"
              >
                <div className="w-10 h-10 rounded-xl bg-crimson-50 dark:bg-crimson-950/60 border border-crimson-200 dark:border-crimson-900/60 flex items-center justify-center text-[#B91C1C] dark:text-[#F87171] group-hover:bg-[#B91C1C] group-hover:text-white transition-colors">
                  <Zap className="w-4 h-4" />
                </div>
                <span className="font-mono text-[10px] font-bold tabular-nums text-black dark:text-white">
                  {(profile?.xp ?? 0).toLocaleString()} XP
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() =>
                setActiveRailPanel((p) => (p === 'progress' ? null : 'progress'))
              }
              aria-expanded={activeRailPanel === 'progress'}
              title={`${activeSubtopic ? activeSubtopic.title : lesson.title}: ${lessonStagePct}% done · ${specificTopicRemainingPct}% of topic remaining`}
              className="group flex flex-col items-center gap-1.5 focus:outline-none"
            >
              <div className="relative w-11 h-11 flex items-center justify-center">
                <svg className="w-11 h-11 -rotate-90" viewBox="0 0 42 42">
                  <circle
                    cx="21"
                    cy="21"
                    r={ringRadius}
                    fill="none"
                    className="stroke-slate-200 dark:stroke-white/10"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="21"
                    cy="21"
                    r={ringRadius}
                    fill="none"
                    className="stroke-emerald-500 transition-all duration-300"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                  />
                </svg>
                <span className="absolute font-mono text-[10px] font-bold tabular-nums text-slate-800 dark:text-white">
                  {lessonStagePct}%
                </span>
              </div>
              <span
                className={`text-[11px] font-medium transition-colors ${
                  activeRailPanel === 'progress'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
              >
                Progress
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveRailPanel((p) => (p === 'notes' ? null : 'notes'))
              }
              aria-expanded={activeRailPanel === 'notes'}
              className="group flex flex-col items-center gap-1.5 focus:outline-none"
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  activeRailPanel === 'notes'
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-crimson-50 dark:bg-crimson-950/60 text-[#991B1B] dark:text-[#F87171] group-hover:bg-crimson-100 dark:group-hover:bg-crimson-900/60'
                }`}
              >
                <NotebookPen className="w-4 h-4" />
              </div>
              <span
                className={`text-[11px] font-medium transition-colors ${
                  activeRailPanel === 'notes'
                    ? 'text-[#991B1B] dark:text-[#F87171]'
                    : 'text-neutral-600 dark:text-neutral-400 group-hover:text-black dark:group-hover:text-white'
                }`}
              >
                Notes
              </span>
            </button>
          </div>

          {/* Bottom: Quick Dark/Light Mode + Language/Level + Settings */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="group flex flex-col items-center gap-1 focus:outline-none"
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-neutral-100 dark:bg-white/[0.08] text-black dark:text-white group-hover:bg-[#B91C1C] group-hover:text-white transition-colors">
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </div>
              <span className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400 group-hover:text-black dark:group-hover:text-white">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveRailPanel((p) => (p === 'language' ? null : 'language'))
              }
              aria-expanded={activeRailPanel === 'language'}
              aria-label="Language and teaching level"
              title="Language & Teaching Level"
              className={`p-2.5 rounded-xl transition-colors ${
                activeRailPanel === 'language'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Globe className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveRailPanel((p) => (p === 'settings' ? null : 'settings'))
              }
              aria-expanded={activeRailPanel === 'settings'}
              aria-label="Classroom settings"
              title="Settings & Navigation"
              className={`p-2.5 rounded-xl transition-colors ${
                activeRailPanel === 'settings'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* RAIL POPOVER: SUBTOPIC & SPECIFIC TOPIC PROGRESS + REMAINING */}
          {activeRailPanel === 'progress' && (
            <div className="absolute right-[76px] top-1/2 -translate-y-1/2 w-80 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-5 space-y-4 z-50">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-black dark:text-white truncate">
                    {activeSubtopic ? activeSubtopic.title : lesson.title}
                  </h3>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                    {activeSubtopic ? lesson.title : 'Specific Topic Overview'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close progress panel"
                  onClick={() => setActiveRailPanel(null)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-black dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Active Subtopic Progress & Remaining */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {activeSubtopic ? 'Current Subtopic' : 'Current Lesson'}
                  </span>
                  <span className="font-mono font-semibold text-[#991B1B] dark:text-[#F87171]">
                    {lessonStagePct}% · {subtopicRemainingPct}% left
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#B91C1C] rounded-full transition-all duration-300"
                    style={{ width: `${lessonStagePct}%` }}
                  />
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 tabular-nums">
                  Stage {currentStage} of {CLASSROOM_STAGES.length} · {completedStages.length} done ·{' '}
                  {subtopicRemainingStages} remaining
                </p>
              </div>

              {/* Specific Topic Overall Remaining Bar */}
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span className="font-semibold text-black dark:text-white">
                    This Topic Overall
                  </span>
                  <span className="font-mono text-neutral-700 dark:text-neutral-300">
                    {specificTopicPct}% done · {specificTopicRemainingPct}% rest
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-black dark:bg-white rounded-full transition-all duration-300"
                    style={{ width: `${specificTopicPct}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Course total: {coursePct}% · Switching subtopics resets active counter to 0%
                </p>
              </div>

              {richTopic && richTopic.subtopics.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      Subtopics in This Topic
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {subtopicProgressItems.filter((s) => s.pct >= 100).length}/
                      {subtopicProgressItems.length}
                    </span>
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectSubtopic(null);
                        setActiveRailPanel(null);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] rounded-lg transition-colors ${
                        !activeSubtopic
                          ? 'bg-emerald-600 text-white font-medium'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">Topic Overview</span>
                      <span className="font-mono tabular-nums shrink-0 opacity-90">
                        {!activeSubtopic
                          ? `${lessonStagePct}%`
                          : `${subtopicProgressMap[`${effectiveTopicId}::overview`] ?? 0}%`}
                      </span>
                    </button>
                    {subtopicProgressItems.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          handleSelectSubtopic(sub.id);
                          setActiveRailPanel(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] rounded-lg transition-colors ${
                          sub.isActive
                            ? 'bg-emerald-600 text-white font-medium'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">{sub.title}</span>
                        <span className="font-mono tabular-nums shrink-0 opacity-90">
                          {sub.pct}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-0.5 max-h-40 overflow-y-auto pr-1 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                {CLASSROOM_STAGES.map((st) => {
                  const isDone = completedStages.includes(st.stage);
                  const isCurrent = currentStage === st.stage;
                  return (
                    <button
                      key={st.stage}
                      type="button"
                      onClick={() => {
                        setActiveRailPanel(null);
                        dispatchToLeftTeacher({
                          mode: 'teach_me',
                          stageIndex: st.stage,
                          title: `Stage ${st.stage} of ${CLASSROOM_STAGES.length} · ${st.label}`,
                          prompt: '',
                        });
                      }}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        isCurrent
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="font-mono tabular-nums text-[11px] w-5 opacity-70">
                        {st.stage}.
                      </span>
                      <span className="truncate flex-1">{st.label}</span>
                      {isDone && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {learningObjectivesList.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <Target className="w-3.5 h-3.5 text-emerald-500" />
                    Objectives
                  </div>
                  <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {learningObjectivesList.slice(0, 2).map((obj, idx) => (
                      <li key={idx} className="leading-snug">
                        {idx + 1}. {obj}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* RAIL POPOVER: PERSONAL LESSON NOTES */}
          {activeRailPanel === 'notes' && (
            <div className="absolute right-[76px] top-1/2 -translate-y-1/2 w-80 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-5 space-y-3 z-50">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-black dark:text-white">
                    Lesson Notes
                  </h3>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 truncate max-w-[210px]">
                    {lesson.title}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close notes"
                  onClick={() => setActiveRailPanel(null)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-black dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                value={lessonNotes}
                onChange={(e) => handleNotesChange(e.target.value)}
                rows={8}
                placeholder="Write key takeaways, syntax reminders, or questions to revisit..."
                className="w-full p-3 text-xs leading-relaxed rounded-xl border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-white/[0.04] text-black dark:text-white placeholder:text-neutral-400 focus:outline-none focus:border-[#B91C1C] resize-none"
              />
              <p className="text-[11px] text-neutral-500">
                Saved automatically for this lesson.
              </p>
            </div>
          )}

          {/* RAIL POPOVER: LANGUAGE STYLE & DIFFICULTY LEVEL */}
          {activeRailPanel === 'language' && (
            <div className="absolute right-[76px] bottom-14 w-64 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-4 space-y-4 z-50">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Teaching Style
                </h3>
                <button
                  type="button"
                  aria-label="Close language settings"
                  onClick={() => setActiveRailPanel(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Explanation Language
                </label>
                <div className="grid grid-cols-1 gap-1">
                  {(
                    [
                      { id: 'standard', label: 'Standard English' },
                      { id: 'simple_english', label: 'Simple English' },
                      { id: 'telugu_english', label: 'Telugu-English' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguageStyle(opt.id)}
                      className={`px-3 py-2 rounded-lg text-xs text-left transition-colors ${
                        languageStyle === opt.id
                          ? 'bg-emerald-600 text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Difficulty Level
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] capitalize text-center transition-colors ${
                        level === lvl
                          ? 'bg-emerald-600 text-white font-medium'
                          : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* RAIL POPOVER: SETTINGS, THEME & NAVIGATION */}
          {activeRailPanel === 'settings' && (
            <div className="absolute right-[76px] bottom-4 w-64 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-white/15 shadow-2xl p-4 space-y-3 z-50">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-black dark:text-white">
                  Classroom Settings
                </h3>
                <button
                  type="button"
                  aria-label="Close settings"
                  onClick={() => setActiveRailPanel(null)}
                  className="p-1 rounded-lg text-neutral-400 hover:text-black dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs text-black dark:text-white">
                  <span className="font-medium">Display Mode</span>
                  <ThemeModeSwitch variant="compact" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLeftCollapsed((c) => !c);
                    setActiveRailPanel(null);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  <span className="inline-flex items-center gap-2">
                    {leftCollapsed ? (
                      <PanelLeftOpen className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <PanelLeftClose className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {leftCollapsed ? 'Show AI Teacher' : 'Expand Workspace'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      navigate(`/login?redirect=/learn/${course.slug}/${lesson.id}`);
                      return;
                    }
                    toggleSaveCourse(course.slug);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        profile?.savedCourses?.includes(course.slug)
                          ? 'text-[#B91C1C] fill-[#B91C1C]'
                          : 'text-slate-400'
                      }`}
                    />
                    {profile?.savedCourses?.includes(course.slug)
                      ? 'Bookmarked Course'
                      : 'Bookmark Course'}
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={!prevLesson}
                  onClick={() => {
                    if (prevLesson) {
                      setSelectedSubtopicId(null);
                      setActiveRailPanel(null);
                      navigate(`/learn/${course.slug}/${prevLesson.id}`);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={!nextLesson}
                  onClick={() => {
                    if (nextLesson) {
                      setSelectedSubtopicId(null);
                      setActiveRailPanel(null);
                      navigate(`/learn/${course.slug}/${nextLesson.id}`);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-xs border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40"
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                <Link
                  to={`/courses/${course.slug}`}
                  className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Back to Tutorial
                </Link>
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#991B1B] dark:text-[#F87171] hover:underline"
                >
                  <User className="w-3.5 h-3.5" />
                  {user ? 'tech.com Hub' : 'Sign In'}
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* COLLAPSIBLE COURSE OUTLINE DRAWER (Overlay — Keeps Two-Panel Separation Pure) */}
      {outlineOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex"
          onClick={() => setOutlineOpen(false)}
        >
          <aside
            className="w-80 max-w-[85vw] h-full bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                    {course.title}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {completedLessons.length}/{allLessons.length} topics completed ({coursePct}%)
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close course outline"
                  onClick={() => setOutlineOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <Link
                to={`/courses/${course.slug}`}
                onClick={() => setOutlineOpen(false)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Tutorial Overview
              </Link>
            </div>

            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500">Lesson progression</span>
              <button
                type="button"
                onClick={() => setStrictLockMode((s) => !s)}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {strictLockMode ? 'Sequential Lock: On' : 'Open Navigation'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {course.chapters.map((ch, chIdx) => {
                const isChOpen = expandedChapters[ch.id] ?? ch.id === currentChapter?.id;
                const rc = richCourse?.chapters.find((x) => x.id === ch.id);
                return (
                  <div
                    key={ch.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChapters((prev) => ({ ...prev, [ch.id]: !isChOpen }))
                      }
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2 text-left text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <span className="truncate">
                        {chIdx + 1}. {ch.title}
                      </span>
                      {isChOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>

                    {isChOpen && (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {ch.lessons.map((l) => {
                          const flatIdx = allLessons.findIndex((x) => x.id === l.id);
                          const unlocked = isLessonUnlocked(flatIdx);
                          const isCompleted = completedLessons.includes(l.id);
                          const isCurrent = l.id === lesson.id;
                          const rt = rc?.topics.find((t) => t.id === l.id || t.slug === l.id);
                          const hasSubs = Boolean(rt && rt.subtopics.length > 0);
                          const isSubsOpen = expandedTopics[l.id] ?? isCurrent;
                          const mRec = topicMastery.find((m) => m.topicId === (rt?.id || l.id));

                          return (
                            <div key={l.id} className="bg-white dark:bg-slate-950">
                              <div className="flex items-center">
                                <button
                                  type="button"
                                  disabled={!unlocked}
                                  onClick={() => {
                                    handleSelectSubtopic(null);
                                    setOutlineOpen(false);
                                    if (!isCurrent) {
                                      navigate(`/learn/${course.slug}/${l.id}`);
                                    }
                                  }}
                                  className={`flex-1 px-3 py-2 text-left text-xs flex items-center gap-2 transition-colors ${
                                    isCurrent
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                                      : unlocked
                                      ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                                      : 'text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  {!unlocked ? (
                                    <Lock className="w-3.5 h-3.5 shrink-0" />
                                  ) : isCompleted ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  )}
                                  <span className="truncate flex-1">{l.title}</span>
                                  {mRec && mRec.masteryScore > 0 && (
                                    <span className="font-mono text-[10px] text-emerald-600 tabular-nums">
                                      {mRec.masteryScore}%
                                    </span>
                                  )}
                                </button>
                                {hasSubs && (
                                  <button
                                    type="button"
                                    aria-label="Toggle subtopics"
                                    onClick={() =>
                                      setExpandedTopics((p) => ({ ...p, [l.id]: !isSubsOpen }))
                                    }
                                    className="px-2 py-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                  >
                                    {isSubsOpen ? (
                                      <ChevronDown className="w-3 h-3" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {hasSubs && isSubsOpen && rt && (
                                <div className="pl-7 pr-3 pb-2 space-y-1">
                                  {rt.subtopics.map((sub) => {
                                    const isSubActive = isCurrent && selectedSubtopicId === sub.id;
                                    const subPct = isSubActive
                                      ? lessonStagePct
                                      : subtopicProgressMap[`${rt.id}::${sub.id}`] ?? 0;
                                    return (
                                      <button
                                        key={sub.id}
                                        type="button"
                                        disabled={!unlocked}
                                        onClick={() => {
                                          if (!isCurrent) {
                                            navigate(`/learn/${course.slug}/${l.id}`);
                                          }
                                          handleSelectSubtopic(sub.id, rt.id);
                                          setOutlineOpen(false);
                                        }}
                                        className={`w-full flex items-center justify-between gap-2 text-left px-2 py-1 rounded text-[11px] transition-colors ${
                                          isSubActive
                                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                        }`}
                                      >
                                        <span className="truncate">{sub.title}</span>
                                        <span className="font-mono text-[10px] tabular-nums shrink-0 opacity-80">
                                          {subPct}%
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
