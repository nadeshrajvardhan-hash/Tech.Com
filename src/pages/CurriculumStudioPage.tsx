import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cloud,
  Cpu,
  Database,
  Download,
  Eye,
  FileCode2,
  FolderPlus,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SubjectDocsManager } from '../components/SubjectDocsManager';
import {
  ApiError,
  apiRequest,
  type AdminAuditLog,
  type AiDiagnosticsResponse,
  type ContentBlock,
  type ContentStatus,
  type CurriculumCourse,
  type DifficultyLevel,
  type KnowledgeStatusSummary,
  type KnowledgeSyncJob,
  type KnowledgeTopicRow,
} from '../lib/api';

interface PythonImportSummary {
  courseId: string;
  courseSlug: string;
  mode: 'draft' | 'published';
  created: { courses: number; chapters: number; topics: number; subtopics: number };
  updated: { courses: number; chapters: number; topics: number; subtopics: number };
  skipped: { courses: number; chapters: number; topics: number; subtopics: number };
  failed: string[];
  validation: {
    chaptersCount: number;
    topicsCount: number;
    subtopicsCount: number;
    exercisesCount: number;
    allLinksValid: boolean;
  };
}

const SYNC_STATUS_STYLES: Record<string, string> = {
  synced: 'text-emerald-700 dark:text-emerald-400',
  pending: 'text-[#991B1B] dark:text-[#F87171]',
  processing: 'text-black dark:text-white',
  failed: 'text-rose-600 dark:text-rose-400',
  outdated: 'text-[#7F1D1D] dark:text-[#FCA5A5]',
  draft: 'text-slate-500 dark:text-slate-400',
  archived: 'text-slate-500 dark:text-slate-400',
  deleted: 'text-rose-500 dark:text-rose-400',
};

type SelectedEntity =
  | { type: 'course'; courseId: string }
  | { type: 'chapter'; courseId: string; chapterId: string }
  | { type: 'topic'; courseId: string; chapterId: string; topicId: string }
  | {
      type: 'subtopic';
      courseId: string;
      chapterId: string;
      topicId: string;
      subtopicId: string;
    }
  | null;

export function CurriculumStudioPage({
  initialTab = 'subject_docs',
}: {
  initialTab?: 'subject_docs' | 'dashboard' | 'studio' | 'knowledge' | 'diagnostics';
} = {}) {
  const { authReady, user, showToast, refreshPublishedCurriculum } = useApp();

  const [tab, setTab] = useState<'subject_docs' | 'dashboard' | 'studio' | 'knowledge' | 'diagnostics'>(
    initialTab
  );
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState<{ status: number; message: string } | null>(
    null
  );

  const [courses, setCourses] = useState<CurriculumCourse[]>([]);
  const [summary, setSummary] = useState<KnowledgeStatusSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [knowledgeTopics, setKnowledgeTopics] = useState<KnowledgeTopicRow[]>([]);
  const [syncJobs, setSyncJobs] = useState<KnowledgeSyncJob[]>([]);
  const [diagnostics, setDiagnostics] = useState<AiDiagnosticsResponse | null>(null);
  const [diagnosticsLoading, setDiagnosticsLoading] = useState(false);
  const [probingAi, setProbingAi] = useState(false);
  const [importingPython, setImportingPython] = useState(false);
  const [importSummary, setImportSummary] = useState<PythonImportSummary | null>(null);

  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<SelectedEntity>(null);

  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);

  // Course editor form state
  const [courseForm, setCourseForm] = useState({
    title: '',
    shortDescription: '',
    description: '',
    category: 'Python',
    technology: 'Python',
    difficulty: 'Beginner' as DifficultyLevel,
    durationHours: 4,
    instructorName: 'tech.com Faculty',
    status: 'draft' as ContentStatus,
    learningOutcomes: '',
    prerequisites: '',
    skills: '',
  });

  // Chapter editor form state
  const [chapterForm, setChapterForm] = useState({
    title: '',
    description: '',
    status: 'published' as ContentStatus,
  });

  // Topic rich editor form state
  const [topicForm, setTopicForm] = useState({
    title: '',
    summary: '',
    description: '',
    difficulty: 'Beginner' as DifficultyLevel,
    durationMinutes: 15,
    xpReward: 100,
    status: 'draft' as ContentStatus,
    learningObjectives: '',
    prerequisites: '',
    importantConcepts: '',
    realWorldApplications: '',
    contentBlocks: [] as ContentBlock[],
    codeExampleLang: 'python' as 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css',
    codeExampleTitle: '',
    codeExampleCode: '',
    codeExampleCaption: '',
    exercisePrompt: '',
    exerciseInstructions: '',
    exerciseLanguage: 'python' as 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css',
    exerciseStarter: '',
    exerciseSolution: '',
    exerciseHint: '',
    exerciseExpectedOutput: '',
    exerciseTestDesc: '',
  });

  // Subtopic editor form state
  const [subtopicForm, setSubtopicForm] = useState({
    title: '',
    explanation: '',
    codeLang: 'python' as 'python' | 'sql' | 'javascript' | 'java' | 'cpp' | 'html' | 'css',
    codeTitle: '',
    codeBody: '',
    codeCaption: '',
    hints: '',
    solution: '',
    referencesText: '',
  });

  // Quick-add modal states
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [showNewCourse, setShowNewCourse] = useState(false);

  const loadStudioData = useCallback(async () => {
    setLoading(true);
    try {
      const [currData, statusData, jobsData] = await Promise.all([
        apiRequest<{
          courses: CurriculumCourse[];
          summary: KnowledgeStatusSummary;
          auditLogs: AdminAuditLog[];
        }>('/api/admin/curriculum'),
        apiRequest<{
          summary: KnowledgeStatusSummary;
          topics: KnowledgeTopicRow[];
        }>('/api/admin/knowledge/status'),
        apiRequest<{ jobs: KnowledgeSyncJob[] }>('/api/admin/knowledge/jobs'),
      ]);
      setAccessDenied(null);
      setCourses(currData.courses);
      setSummary(statusData.summary || currData.summary);
      setAuditLogs(currData.auditLogs || []);
      setKnowledgeTopics(statusData.topics || []);
      setSyncJobs(jobsData.jobs || []);
    } catch (err: unknown) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setAccessDenied({ status: err.status, message: err.message });
      } else {
        showToast(err instanceof Error ? err.message : 'Failed to load studio', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!authReady) return;
    loadStudioData();
  }, [authReady, user, loadStudioData]);

  const loadDiagnostics = useCallback(
    async (probe = false) => {
      if (probe) setProbingAi(true);
      else setDiagnosticsLoading(true);
      try {
        const data = await apiRequest<AiDiagnosticsResponse>(
          probe ? '/api/admin/ai-diagnostics?probe=true' : '/api/admin/ai-diagnostics',
          { timeoutMs: 35_000 }
        );
        setDiagnostics(data);
        if (probe) {
          showToast(
            data.liveProbe?.ok
              ? `Live AI Probe succeeded in ${data.liveProbe.responseTimeMs ?? 0}ms.`
              : `Live AI Probe failed: ${data.liveProbe?.message || 'Unknown error'}`,
            data.liveProbe?.ok ? 'success' : 'error'
          );
        }
      } catch (err: unknown) {
        showToast(
          err instanceof Error ? err.message : 'Unable to fetch AI diagnostics.',
          'error'
        );
      } finally {
        setDiagnosticsLoading(false);
        setProbingAi(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!authReady || accessDenied || tab !== 'diagnostics') return;
    loadDiagnostics(false);
  }, [authReady, accessDenied, tab, loadDiagnostics]);

  const handleImportMasterclass = async (
    target: 'python' | 'java' | 'sql' | 'cpp' | 'html' | 'css',
    mode: 'draft' | 'published'
  ) => {
    setImportingPython(true);
    const labelMap: Record<typeof target, string> = {
      python: 'Python Masterclass',
      java: 'Java Masterclass',
      sql: 'SQL Masterclass',
      cpp: 'C++ Masterclass',
      html: 'HTML5 Mastery Course',
      css: 'CSS3 Mastery Course',
    };
    try {
      const result = await apiRequest<PythonImportSummary>(
        `/api/admin/import/${target}-masterclass`,
        {
          method: 'POST',
          body: { mode },
          timeoutMs: 60_000,
        }
      );
      setImportSummary(result);
      showToast(
        `${labelMap[target]} import complete (${result.created.chapters} chapters created, ${result.skipped.chapters} preserved).`,
        'success'
      );
      await loadStudioData();
      await refreshPublishedCurriculum();
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : `${labelMap[target]} import failed.`,
        'error'
      );
    } finally {
      setImportingPython(false);
    }
  };

  // Poll sync jobs when pending/processing jobs exist
  useEffect(() => {
    if (!summary || (summary.pendingJobs === 0 && summary.processingJobs === 0)) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      loadStudioData();
    }, 2500);
    return () => window.clearTimeout(id);
  }, [summary, loadStudioData]);

  // Hydrate selected entity object
  const selectedObjects = useMemo(() => {
    if (!selected) return null;
    const course = courses.find((c) => c.id === selected.courseId);
    if (!course) return null;
    if (selected.type === 'course') return { type: 'course' as const, course };
    const chapter = course.chapters.find((ch) => ch.id === selected.chapterId);
    if (!chapter) return null;
    if (selected.type === 'chapter') return { type: 'chapter' as const, course, chapter };
    const topic = chapter.topics.find((t) => t.id === selected.topicId);
    if (!topic) return null;
    if (selected.type === 'topic') return { type: 'topic' as const, course, chapter, topic };
    const subtopic = topic.subtopics.find((s) => s.id === selected.subtopicId);
    if (!subtopic) return null;
    return { type: 'subtopic' as const, course, chapter, topic, subtopic };
  }, [selected, courses]);

  // Sync editor form whenever selection changes
  useEffect(() => {
    if (!selectedObjects) return;
    setEditorMode('edit');
    if (selectedObjects.type === 'course') {
      const c = selectedObjects.course;
      setCourseForm({
        title: c.title,
        shortDescription: c.shortDescription,
        description: c.description,
        category: c.category,
        technology: c.technology,
        difficulty: c.difficulty,
        durationHours: c.durationHours,
        instructorName: c.instructor.name,
        status: c.status,
        learningOutcomes: c.learningOutcomes.join('\n'),
        prerequisites: c.prerequisites.join('\n'),
        skills: c.skills.join(', '),
      });
    } else if (selectedObjects.type === 'chapter') {
      const ch = selectedObjects.chapter;
      setChapterForm({
        title: ch.title,
        description: ch.description,
        status: ch.status,
      });
    } else if (selectedObjects.type === 'topic') {
      const t = selectedObjects.topic;
      setTopicForm({
        title: t.title,
        summary: t.summary,
        description: t.description,
        difficulty: t.difficulty,
        durationMinutes: t.durationMinutes,
        xpReward: t.xpReward,
        status: t.status,
        learningObjectives: t.learningObjectives.join('\n'),
        prerequisites: t.prerequisites.join('\n'),
        importantConcepts: t.importantConcepts.join('\n'),
        realWorldApplications: t.realWorldApplications.join('\n'),
        contentBlocks: t.contentBlocks || [],
        codeExampleLang: t.codeExample?.language || 'python',
        codeExampleTitle: t.codeExample?.title || '',
        codeExampleCode: t.codeExample?.code || '',
        codeExampleCaption: t.codeExample?.caption || '',
        exercisePrompt: t.exercise?.prompt || '',
        exerciseInstructions: (t.exercise?.instructions || []).join('\n'),
        exerciseLanguage: t.exercise?.language || 'python',
        exerciseStarter: t.exercise?.starterCode || '',
        exerciseSolution: t.exercise?.solutionCode || '',
        exerciseHint: t.exercise?.hint || '',
        exerciseExpectedOutput: (t.exercise?.expectedOutputContains || []).join('\n'),
        exerciseTestDesc: t.exercise?.testDescription || '',
      });
    } else if (selectedObjects.type === 'subtopic') {
      const s = selectedObjects.subtopic;
      const firstCode = s.codeExamples[0];
      setSubtopicForm({
        title: s.title,
        explanation: s.explanation,
        codeLang: firstCode?.language || 'python',
        codeTitle: firstCode?.title || '',
        codeBody: firstCode?.code || '',
        codeCaption: firstCode?.caption || '',
        hints: s.hints.join('\n'),
        solution: s.solution || '',
        referencesText: s.references.map((r) => `${r.label} | ${r.url}`).join('\n'),
      });
    }
  }, [selected]);

  // --- CRUD Handlers ---

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCourseTitle.trim().length < 2) return;
    setSaving(true);
    try {
      const created = await apiRequest<{ id: string }>('/api/admin/courses', {
        method: 'POST',
        body: {
          title: newCourseTitle.trim(),
          description: `Comprehensive interactive course on ${newCourseTitle.trim()}.`,
          category: 'Python',
          technology: 'Python',
          difficulty: 'Beginner',
          status: 'draft',
        },
      });
      setNewCourseTitle('');
      setShowNewCourse(false);
      await loadStudioData();
      await refreshPublishedCurriculum();
      setExpandedCourses((p) => ({ ...p, [created.id]: true }));
      setSelected({ type: 'course', courseId: created.id });
      showToast('Course draft created.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to create course', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCourse = async (overrideStatus?: ContentStatus) => {
    if (!selectedObjects || selectedObjects.type !== 'course') return;
    setSaving(true);
    try {
      const status = overrideStatus ?? courseForm.status;
      await apiRequest(`/api/admin/courses/${selectedObjects.course.id}`, {
        method: 'PUT',
        body: {
          title: courseForm.title,
          shortDescription: courseForm.shortDescription,
          description: courseForm.description,
          category: courseForm.category,
          technology: courseForm.technology,
          difficulty: courseForm.difficulty,
          durationHours: Number(courseForm.durationHours),
          instructorName: courseForm.instructorName,
          status,
          learningOutcomes: courseForm.learningOutcomes
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          prerequisites: courseForm.prerequisites
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          skills: courseForm.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      setCourseForm((prev) => ({ ...prev, status }));
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast(`Course saved (${status}).`, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save course', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/courses/${courseId}`, { method: 'DELETE' });
      setSelected(null);
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Course deleted and excluded from AI retrieval.', 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete course', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddChapter = async (courseId: string) => {
    setSaving(true);
    try {
      const created = await apiRequest<{ id: string }>('/api/admin/chapters', {
        method: 'POST',
        body: {
          courseId,
          title: 'New Chapter',
          description: 'Describe what learners will master in this chapter.',
        },
      });
      await loadStudioData();
      setExpandedCourses((p) => ({ ...p, [courseId]: true }));
      setExpandedChapters((p) => ({ ...p, [created.id]: true }));
      setSelected({ type: 'chapter', courseId, chapterId: created.id });
      showToast('Chapter added.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to add chapter', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveChapter = async () => {
    if (!selectedObjects || selectedObjects.type !== 'chapter') return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/chapters/${selectedObjects.chapter.id}`, {
        method: 'PUT',
        body: chapterForm,
      });
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Chapter updated.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update chapter', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChapter = async (chapterId: string) => {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/chapters/${chapterId}`, { method: 'DELETE' });
      setSelected(null);
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Chapter deleted.', 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete chapter', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTopic = async (courseId: string, chapterId: string) => {
    setSaving(true);
    try {
      const created = await apiRequest<{ id: string }>('/api/admin/topics', {
        method: 'POST',
        body: {
          courseId,
          chapterId,
          title: 'New Topic',
          summary: 'Concise overview of this topic.',
          description: 'Write the full explanation for this topic here.',
          status: 'draft',
          difficulty: 'Beginner',
          learningObjectives: ['Understand core concepts', 'Apply in a practical coding drill'],
        },
      });
      await loadStudioData();
      setExpandedChapters((p) => ({ ...p, [chapterId]: true }));
      setExpandedTopics((p) => ({ ...p, [created.id]: true }));
      setSelected({ type: 'topic', courseId, chapterId, topicId: created.id });
      showToast('Topic draft added.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to add topic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTopic = async (overrideStatus?: ContentStatus) => {
    if (!selectedObjects || selectedObjects.type !== 'topic') return;
    setSaving(true);
    try {
      const status = overrideStatus ?? topicForm.status;
      const codeExample = topicForm.codeExampleCode.trim()
        ? {
            language: topicForm.codeExampleLang,
            title: topicForm.codeExampleTitle.trim() || `${topicForm.title} Example`,
            code: topicForm.codeExampleCode,
            caption: topicForm.codeExampleCaption.trim(),
          }
        : null;

      const exercise = topicForm.exercisePrompt.trim()
        ? {
            language: topicForm.exerciseLanguage,
            prompt: topicForm.exercisePrompt.trim(),
            instructions: topicForm.exerciseInstructions
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
            starterCode: topicForm.exerciseStarter,
            solutionCode: topicForm.exerciseSolution,
            hint: topicForm.exerciseHint.trim() || 'Review the topic example carefully.',
            expectedOutputContains: topicForm.exerciseExpectedOutput
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
            testDescription:
              topicForm.exerciseTestDesc.trim() || 'Output must match expected assertions.',
          }
        : null;

      await apiRequest(`/api/admin/topics/${selectedObjects.topic.id}`, {
        method: 'PUT',
        body: {
          title: topicForm.title,
          summary: topicForm.summary,
          description: topicForm.description,
          difficulty: topicForm.difficulty,
          durationMinutes: Number(topicForm.durationMinutes),
          xpReward: Number(topicForm.xpReward),
          status,
          learningObjectives: topicForm.learningObjectives
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          prerequisites: topicForm.prerequisites
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          importantConcepts: topicForm.importantConcepts
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          realWorldApplications: topicForm.realWorldApplications
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          contentBlocks: topicForm.contentBlocks,
          codeExample,
          exercise,
        },
      });
      setTopicForm((prev) => ({ ...prev, status }));
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast(
        status === 'published'
          ? 'Topic published — AI knowledge synchronization triggered!'
          : `Topic saved as ${status}.`,
        'success'
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save topic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/topics/${topicId}`, { method: 'DELETE' });
      setSelected(null);
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Topic deleted and immediately removed from AI retrieval.', 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete topic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubtopic = async (courseId: string, chapterId: string, topicId: string) => {
    setSaving(true);
    try {
      const created = await apiRequest<{ id: string }>('/api/admin/subtopics', {
        method: 'POST',
        body: {
          topicId,
          title: 'New Subtopic',
          explanation: 'Detailed explanation of this specific subtopic.',
        },
      });
      await loadStudioData();
      setExpandedTopics((p) => ({ ...p, [topicId]: true }));
      setSelected({
        type: 'subtopic',
        courseId,
        chapterId,
        topicId,
        subtopicId: created.id,
      });
      showToast('Subtopic added.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to add subtopic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubtopic = async () => {
    if (!selectedObjects || selectedObjects.type !== 'subtopic') return;
    setSaving(true);
    try {
      const codeExamples = subtopicForm.codeBody.trim()
        ? [
            {
              language: subtopicForm.codeLang,
              title: subtopicForm.codeTitle.trim() || `${subtopicForm.title} Example`,
              code: subtopicForm.codeBody,
              caption: subtopicForm.codeCaption.trim(),
            },
          ]
        : [];

      const references = subtopicForm.referencesText
        .split('\n')
        .map((line) => line.split('|').map((p) => p.trim()))
        .filter((parts) => parts.length === 2 && parts[0] && parts[1])
        .map(([label, url]) => ({ label, url }));

      await apiRequest(`/api/admin/subtopics/${selectedObjects.subtopic.id}`, {
        method: 'PUT',
        body: {
          title: subtopicForm.title,
          explanation: subtopicForm.explanation,
          codeExamples,
          hints: subtopicForm.hints
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          solution: subtopicForm.solution,
          references,
        },
      });
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Subtopic saved & parent topic re-sync queued if published.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save subtopic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubtopic = async (subtopicId: string) => {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/subtopics/${subtopicId}`, { method: 'DELETE' });
      setSelected(null);
      await loadStudioData();
      await refreshPublishedCurriculum();
      showToast('Subtopic deleted.', 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete subtopic', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (
    endpointPrefix: 'courses' | 'chapters' | 'topics' | 'subtopics',
    items: { id: string; sortOrder: number }[],
    index: number,
    direction: -1 | 1
  ) => {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= items.length) return;
    const current = items[index];
    const target = items[swapIdx];
    try {
      await Promise.all([
        apiRequest(`/api/admin/${endpointPrefix}/${current.id}`, {
          method: 'PUT',
          body: { sortOrder: target.sortOrder === current.sortOrder ? swapIdx : target.sortOrder },
        }),
        apiRequest(`/api/admin/${endpointPrefix}/${target.id}`, {
          method: 'PUT',
          body: { sortOrder: current.sortOrder === target.sortOrder ? index : current.sortOrder },
        }),
      ]);
      await loadStudioData();
      await refreshPublishedCurriculum();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Reorder failed', 'error');
    }
  };

  const handleReindex = async (scope: 'topic' | 'chapter' | 'course' | 'all', targetId = 'all') => {
    try {
      await apiRequest('/api/admin/knowledge/reindex', {
        method: 'POST',
        body: { scope, targetId },
      });
      showToast(`AI knowledge reindex queued (${scope}).`, 'success');
      await loadStudioData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to queue reindex', 'error');
    }
  };

  const handleRetryJob = async (jobId: string) => {
    try {
      await apiRequest(`/api/admin/knowledge/retry/${jobId}`, { method: 'POST' });
      showToast('Synchronization job queued for retry.', 'success');
      await loadStudioData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to retry job', 'error');
    }
  };

  const addContentBlock = (type: ContentBlock['type']) => {
    const template: ContentBlock =
      type === 'heading'
        ? { type: 'heading', text: 'Section Heading' }
        : type === 'bullets'
        ? { type: 'bullets', items: ['Key takeaway 1', 'Key takeaway 2'] }
        : type === 'code'
        ? { type: 'code', language: 'python', code: '# Example\nprint("Hello")', caption: 'Sample snippet' }
        : type === 'table'
        ? { type: 'table', headers: ['Concept', 'Purpose'], rows: [['Item A', 'Description']] }
        : type === 'image'
        ? { type: 'image', imageUrl: '/src/assets/images/course_python_ai_1796973098043.jpg', caption: 'Diagram caption' }
        : { type: 'paragraph', text: 'Write a clear explanation paragraph here.' };

    setTopicForm((prev) => ({
      ...prev,
      contentBlocks: [...prev.contentBlocks, template],
    }));
  };

  if (!authReady || (loading && !accessDenied && courses.length === 0)) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-slate-500">
        Verifying owner credentials with backend...
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <ShieldAlert className="w-11 h-11 text-rose-500 mx-auto" />
        <p className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400">
          HTTP {accessDenied.status}
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Platform Owner Authorization Required
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {accessDenied.message} Curriculum Studio and AI Knowledge Synchronization controls are strictly protected by server-side authorization.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            to="/dashboard"
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Studio Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
            Owner-Only Authoring & RAG Pipeline
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Curriculum Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Publish, revise, or archive curriculum content — the AI Teaching Agent synchronizes automatically via embeddings & revision tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'subject_docs', label: 'Subject Docs (Cloud DB)', icon: Cloud },
              { id: 'studio', label: 'Curriculum Editor', icon: BookOpen },
              { id: 'dashboard', label: 'Studio Dashboard', icon: Layers },
              { id: 'knowledge', label: 'AI Knowledge Center', icon: Cpu },
              { id: 'diagnostics', label: 'AI Diagnostics', icon: Activity },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              loadStudioData();
              if (tab === 'diagnostics') loadDiagnostics(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* TAB 0: SUBJECT DOCS (FREE CLOUD FIRESTORE DB -> AI TEACHER) */}
      {tab === 'subject_docs' && (
        <SubjectDocsManager
          existingCourses={courses}
          showToast={showToast}
          onSynced={async () => {
            await loadStudioData();
            await refreshPublishedCurriculum();
          }}
        />
      )}

      {/* TAB 1: STUDIO DASHBOARD */}
      {tab === 'dashboard' && summary && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Courses', value: summary.totalCourses },
              { label: 'Total Chapters', value: summary.totalChapters },
              { label: 'Total Topics', value: summary.totalTopics },
              { label: 'Total Subtopics', value: summary.totalSubtopics },
              { label: 'Published Topics', value: summary.publishedTopics },
              { label: 'Draft Topics', value: summary.draftTopics },
              { label: 'Archived Topics', value: summary.archivedTopics },
              { label: 'AI Indexed Topics', value: summary.indexedTopics },
              { label: 'Pending Sync Jobs', value: summary.pendingJobs + summary.processingJobs },
              { label: 'Failed Sync Jobs', value: summary.failedJobs },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {kpi.label}
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          {/* Validated Masterclass Curriculum Importers */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Validated Idempotent Curriculum Importers
                </p>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  Core CSE Mastery Guides (Python · Java · SQL · C++ · HTML5 · CSS3)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-3xl">
                  Idempotently imports official structured courses into SQLite as native chapters, topics, worked examples, and exercises. Existing owner-edited courses and chapters are preserved and never overwritten.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'python', label: 'Python (22 ch)' },
                    { key: 'java', label: 'Java (12 ch)' },
                    { key: 'sql', label: 'SQL (5 ch)' },
                    { key: 'cpp', label: 'C++17 (11 ch)' },
                    { key: 'html', label: 'HTML5 (5 ch)' },
                    { key: 'css', label: 'CSS3 (4 ch)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    disabled={importingPython}
                    onClick={() => handleImportMasterclass(item.key, 'published')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {importingPython ? 'Syncing...' : `Import ${item.label}`}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={importingPython}
                  onClick={() => handleImportMasterclass('python', 'draft')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Python Draft
                </button>
              </div>
            </div>

            {importSummary && (
              <div className="grid sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Created Records</div>
                  <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                    {importSummary.created.chapters} ch · {importSummary.created.topics} topics ·{' '}
                    {importSummary.created.subtopics} sub
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Preserved (Skipped)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    {importSummary.skipped.chapters} ch · {importSummary.skipped.topics} topics ·{' '}
                    {importSummary.skipped.subtopics} sub
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Validation Status</div>
                  <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                    {importSummary.validation.allLinksValid ? 'PASSED' : 'ISSUES'} (
                    {importSummary.validation.chaptersCount} ch /{' '}
                    {importSummary.validation.exercisesCount} ex)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Failed Records</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-1">
                    {importSummary.failed.length}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Owner Audit Trail</h2>
              <span className="text-xs text-slate-500">Latest 40 curriculum & sync actions</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {auditLogs.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No owner actions recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        {log.action}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {log.entityType} · {log.entityId}
                      </span>
                    </div>
                    <div className="text-slate-400 font-mono">
                      {log.actorEmail} · {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CURRICULUM MANAGER & RICH EDITOR */}
      {tab === 'studio' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Tree: Course -> Chapter -> Topic -> Subtopic */}
          <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold">Curriculum Hierarchy</h2>
              <button
                type="button"
                onClick={() => setShowNewCourse((s) => !s)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <Plus className="w-3.5 h-3.5" />
                New Course
              </button>
            </div>

            {showNewCourse && (
              <form
                onSubmit={handleCreateCourse}
                className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-2"
              >
                <input
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="Course title..."
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white"
                >
                  Create
                </button>
              </form>
            )}

            <div className="p-3 space-y-2 max-h-[75vh] overflow-y-auto">
              {courses.map((course, cIdx) => {
                const cOpen = Boolean(expandedCourses[course.id]);
                const cSelected =
                  selected?.type === 'course' && selected.courseId === course.id;
                return (
                  <div
                    key={course.id}
                    className="border border-slate-200/80 dark:border-slate-800 rounded-lg overflow-hidden"
                  >
                    <div
                      className={`px-2.5 py-2 flex items-center justify-between gap-1.5 text-xs ${
                        cSelected
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : 'bg-slate-50/70 dark:bg-slate-950/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCourses((p) => ({ ...p, [course.id]: !cOpen }))
                        }
                        className="p-0.5 text-slate-400 hover:text-slate-700"
                      >
                        {cOpen ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected({ type: 'course', courseId: course.id })}
                        className="flex-1 text-left truncate"
                      >
                        {course.title}
                      </button>
                      <span className="text-[10px] font-mono uppercase text-slate-500">
                        {course.status}
                      </span>
                      <div className="flex items-center">
                        <button
                          type="button"
                          title="Move Up"
                          onClick={() => handleReorder('courses', courses, cIdx, -1)}
                          className="p-0.5 text-slate-400 hover:text-slate-800"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Move Down"
                          onClick={() => handleReorder('courses', courses, cIdx, 1)}
                          className="p-0.5 text-slate-400 hover:text-slate-800"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Add Chapter"
                          onClick={() => handleAddChapter(course.id)}
                          className="p-0.5 text-emerald-600 hover:text-emerald-700"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {cOpen && (
                      <div className="pl-4 pr-2 py-2 space-y-2 bg-white dark:bg-slate-900">
                        {course.chapters.length === 0 ? (
                          <p className="text-[11px] text-slate-400 pl-2">
                            No chapters yet. Click + to add one.
                          </p>
                        ) : (
                          course.chapters.map((chapter, chIdx) => {
                            const chOpen = expandedChapters[chapter.id] !== false;
                            const chSelected =
                              selected?.type === 'chapter' &&
                              selected.chapterId === chapter.id;
                            return (
                              <div key={chapter.id} className="space-y-1">
                                <div
                                  className={`px-2 py-1.5 rounded-md flex items-center justify-between gap-1 text-xs ${
                                    chSelected
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedChapters((p) => ({
                                        ...p,
                                        [chapter.id]: !chOpen,
                                      }))
                                    }
                                    className="p-0.5 text-slate-400"
                                  >
                                    {chOpen ? (
                                      <ChevronDown className="w-3 h-3" />
                                    ) : (
                                      <ChevronRight className="w-3 h-3" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelected({
                                        type: 'chapter',
                                        courseId: course.id,
                                        chapterId: chapter.id,
                                      })
                                    }
                                    className="flex-1 text-left truncate font-medium"
                                  >
                                    {chapter.title}
                                  </button>
                                  <button
                                    type="button"
                                    title="Move Chapter Up"
                                    onClick={() =>
                                      handleReorder('chapters', course.chapters, chIdx, -1)
                                    }
                                    className="p-0.5 text-slate-400 hover:text-slate-800"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Add Topic"
                                    onClick={() => handleAddTopic(course.id, chapter.id)}
                                    className="p-0.5 text-emerald-600"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {chOpen && (
                                  <div className="pl-4 space-y-1 border-l border-slate-200 dark:border-slate-800 ml-2">
                                    {chapter.topics.map((topic, tIdx) => {
                                      const tOpen = Boolean(expandedTopics[topic.id]);
                                      const tSelected =
                                        selected?.type === 'topic' &&
                                        selected.topicId === topic.id;
                                      return (
                                        <div key={topic.id} className="space-y-0.5">
                                          <div
                                            className={`px-2 py-1.5 rounded-md flex items-center justify-between gap-1 text-xs ${
                                              tSelected
                                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                            }`}
                                          >
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setExpandedTopics((p) => ({
                                                  ...p,
                                                  [topic.id]: !tOpen,
                                                }))
                                              }
                                              className="p-0.5 text-slate-400"
                                            >
                                              {tOpen ? (
                                                <ChevronDown className="w-3 h-3" />
                                              ) : (
                                                <ChevronRight className="w-3 h-3" />
                                              )}
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setSelected({
                                                  type: 'topic',
                                                  courseId: course.id,
                                                  chapterId: chapter.id,
                                                  topicId: topic.id,
                                                })
                                              }
                                              className="flex-1 text-left truncate"
                                            >
                                              {topic.title}
                                            </button>
                                            <span
                                              className={`text-[10px] font-mono ${
                                                SYNC_STATUS_STYLES[topic.syncStatus] ||
                                                'text-slate-400'
                                              }`}
                                              title={`Status: ${topic.status} | AI Sync: ${topic.syncStatus}`}
                                            >
                                              {topic.syncStatus}
                                            </span>
                                            <button
                                              type="button"
                                              title="Move Topic Up"
                                              onClick={() =>
                                                handleReorder(
                                                  'topics',
                                                  chapter.topics,
                                                  tIdx,
                                                  -1
                                                )
                                              }
                                              className="p-0.5 text-slate-400"
                                            >
                                              <ArrowUp className="w-2.5 h-2.5" />
                                            </button>
                                            <button
                                              type="button"
                                              title="Add Subtopic"
                                              onClick={() =>
                                                handleAddSubtopic(
                                                  course.id,
                                                  chapter.id,
                                                  topic.id
                                                )
                                              }
                                              className="p-0.5 text-emerald-600"
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          </div>

                                          {tOpen && (
                                            <div className="pl-5 space-y-0.5">
                                              {topic.subtopics.map((sub, sIdx) => {
                                                const sSelected =
                                                  selected?.type === 'subtopic' &&
                                                  selected.subtopicId === sub.id;
                                                return (
                                                  <div
                                                    key={sub.id}
                                                    className={`px-2 py-1 rounded flex items-center justify-between gap-1 text-[11px] ${
                                                      sSelected
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                    }`}
                                                  >
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setSelected({
                                                          type: 'subtopic',
                                                          courseId: course.id,
                                                          chapterId: chapter.id,
                                                          topicId: topic.id,
                                                          subtopicId: sub.id,
                                                        })
                                                      }
                                                      className="flex-1 text-left truncate"
                                                    >
                                                      · {sub.title}
                                                    </button>
                                                    <button
                                                      type="button"
                                                      title="Move Subtopic Up"
                                                      onClick={() =>
                                                        handleReorder(
                                                          'subtopics',
                                                          topic.subtopics,
                                                          sIdx,
                                                          -1
                                                        )
                                                      }
                                                      className="p-0.5 text-slate-400"
                                                    >
                                                      <ArrowUp className="w-2.5 h-2.5" />
                                                    </button>
                                                  </div>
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
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Rich Content Editor */}
          <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            {!selectedObjects ? (
              <div className="py-20 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                <h2 className="font-display text-lg font-bold">
                  Select a Course, Chapter, Topic, or Subtopic
                </h2>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  Expand any item in the curriculum hierarchy on the left to edit content, attach code examples and exercises, preview lessons, or publish changes directly to the AI Teaching Agent.
                </p>
              </div>
            ) : selectedObjects.type === 'course' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400">
                      Course · {courseForm.status}
                    </span>
                    <h2 className="font-display text-xl font-bold">{selectedObjects.course.title}</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveCourse('draft')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveCourse(
                          courseForm.status === 'published' ? 'draft' : 'published'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {courseForm.status === 'published' ? 'Unpublish' : 'Publish Course'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveCourse(
                          courseForm.status === 'archived' ? 'draft' : 'archived'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      {courseForm.status === 'archived' ? 'Restore' : 'Archive'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteCourse(selectedObjects.course.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Course Title</label>
                    <input
                      type="text"
                      value={courseForm.title}
                      onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Instructor</label>
                    <input
                      type="text"
                      value={courseForm.instructorName}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, instructorName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Category</label>
                    <input
                      type="text"
                      value={courseForm.category}
                      onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Technology</label>
                    <input
                      type="text"
                      value={courseForm.technology}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, technology: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Difficulty</label>
                    <select
                      value={courseForm.difficulty}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          difficulty: e.target.value as DifficultyLevel,
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Hours</label>
                    <input
                      type="number"
                      min={0.5}
                      max={200}
                      step={0.5}
                      value={courseForm.durationHours}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, durationHours: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Short Description</label>
                  <input
                    type="text"
                    value={courseForm.shortDescription}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, shortDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Course Description</label>
                  <textarea
                    rows={4}
                    value={courseForm.description}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Learning Outcomes (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={courseForm.learningOutcomes}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, learningOutcomes: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Prerequisites (one per line)
                    </label>
                    <textarea
                      rows={4}
                      value={courseForm.prerequisites}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, prerequisites: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between">
                  <button
                    type="button"
                    onClick={() => handleAddChapter(selectedObjects.course.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Chapter to Course
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReindex('course', selectedObjects.course.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Reindex Course for AI
                  </button>
                </div>
              </div>
            ) : selectedObjects.type === 'chapter' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-xs font-mono text-slate-500">
                      {selectedObjects.course.title} / Chapter
                    </span>
                    <h2 className="font-display text-xl font-bold">
                      {selectedObjects.chapter.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveChapter}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Chapter
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteChapter(selectedObjects.chapter.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Chapter Title</label>
                  <input
                    type="text"
                    value={chapterForm.title}
                    onChange={(e) => setChapterForm({ ...chapterForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Chapter Description</label>
                  <textarea
                    rows={4}
                    value={chapterForm.description}
                    onChange={(e) =>
                      setChapterForm({ ...chapterForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      handleAddTopic(selectedObjects.course.id, selectedObjects.chapter.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Topic to Chapter
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReindex('chapter', selectedObjects.chapter.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Reindex Chapter
                  </button>
                </div>
              </div>
            ) : selectedObjects.type === 'topic' ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{selectedObjects.course.title}</span>
                      <span>/</span>
                      <span>{selectedObjects.chapter.title}</span>
                      <span>·</span>
                      <span className="font-mono">
                        Rev v{selectedObjects.topic.currentRevisionNumber} (AI Synced: v
                        {selectedObjects.topic.syncedRevisionNumber})
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          SYNC_STATUS_STYLES[selectedObjects.topic.syncStatus] || ''
                        }`}
                      >
                        [{selectedObjects.topic.syncStatus}]
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold mt-1">
                      {selectedObjects.topic.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setEditorMode((m) => (m === 'edit' ? 'preview' : 'edit'))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {editorMode === 'edit' ? 'Preview' : 'Back to Edit'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveTopic('draft')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Draft
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveTopic('published')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publish & Sync AI
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleSaveTopic(
                          topicForm.status === 'archived' ? 'draft' : 'archived'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      {topicForm.status === 'archived' ? 'Restore' : 'Archive'}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteTopic(selectedObjects.topic.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                {editorMode === 'preview' ? (
                  <div className="space-y-6 p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {topicForm.difficulty} · {topicForm.durationMinutes} min · +
                        {topicForm.xpReward} XP
                      </span>
                      <h3 className="font-display text-2xl font-bold mt-1">
                        {topicForm.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                        {topicForm.summary}
                      </p>
                    </div>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                      {topicForm.description}
                    </div>
                    {topicForm.contentBlocks.map((b, idx) => (
                      <div key={idx} className="space-y-2">
                        {b.type === 'heading' && (
                          <h4 className="font-display text-lg font-bold">{b.text}</h4>
                        )}
                        {b.type === 'paragraph' && <p className="text-sm">{b.text}</p>}
                        {b.type === 'bullets' && (
                          <ul className="list-disc list-inside text-sm space-y-1">
                            {(b.items || []).map((it, i) => (
                              <li key={i}>{it}</li>
                            ))}
                          </ul>
                        )}
                        {b.type === 'code' && (
                          <pre className="p-4 rounded-lg bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto">
                            <code>{b.code}</code>
                          </pre>
                        )}
                        {b.type === 'image' && b.imageUrl && (
                          <figure className="space-y-1">
                            <img
                              src={b.imageUrl}
                              alt={b.caption || 'Lesson visual'}
                              className="rounded-lg max-h-64 object-cover"
                            />
                            {b.caption && (
                              <figcaption className="text-xs text-slate-500">
                                {b.caption}
                              </figcaption>
                            )}
                          </figure>
                        )}
                        {b.type === 'table' && (
                          <table className="w-full text-xs border border-slate-200 dark:border-slate-800">
                            <thead>
                              <tr className="bg-slate-100 dark:bg-slate-900">
                                {(b.headers || []).map((h, i) => (
                                  <th key={i} className="px-3 py-2 text-left font-semibold">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {(b.rows || []).map((r, rIdx) => (
                                <tr key={rIdx} className="border-t border-slate-200 dark:border-slate-800">
                                  {r.map((cell, cIdx) => (
                                    <td key={cIdx} className="px-3 py-2">
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold mb-1">Topic Title</label>
                        <input
                          type="text"
                          value={topicForm.title}
                          onChange={(e) =>
                            setTopicForm({ ...topicForm, title: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Difficulty</label>
                        <select
                          value={topicForm.difficulty}
                          onChange={(e) =>
                            setTopicForm({
                              ...topicForm,
                              difficulty: e.target.value as DifficultyLevel,
                            })
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Duration (min)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={240}
                          value={topicForm.durationMinutes}
                          onChange={(e) =>
                            setTopicForm({
                              ...topicForm,
                              durationMinutes: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Summary</label>
                      <input
                        type="text"
                        value={topicForm.summary}
                        onChange={(e) =>
                          setTopicForm({ ...topicForm, summary: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Core Topic Explanation
                      </label>
                      <textarea
                        rows={5}
                        value={topicForm.description}
                        onChange={(e) =>
                          setTopicForm({ ...topicForm, description: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Learning Objectives (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={topicForm.learningObjectives}
                          onChange={(e) =>
                            setTopicForm({ ...topicForm, learningObjectives: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Prerequisites (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={topicForm.prerequisites}
                          onChange={(e) =>
                            setTopicForm({ ...topicForm, prerequisites: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Important Concepts (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={topicForm.importantConcepts}
                          onChange={(e) =>
                            setTopicForm({ ...topicForm, importantConcepts: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Real-World Applications (one per line)
                        </label>
                        <textarea
                          rows={3}
                          value={topicForm.realWorldApplications}
                          onChange={(e) =>
                            setTopicForm({
                              ...topicForm,
                              realWorldApplications: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    {/* Rich Structured Content Blocks */}
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold">
                          Rich Learning Content Blocks ({topicForm.contentBlocks.length})
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            ['heading', 'paragraph', 'bullets', 'code', 'table', 'image'] as const
                          ).map((bt) => (
                            <button
                              key={bt}
                              type="button"
                              onClick={() => addContentBlock(bt)}
                              className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:border-emerald-600 capitalize"
                            >
                              + {bt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {topicForm.contentBlocks.map((block, bIdx) => (
                          <div
                            key={bIdx}
                            className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono uppercase font-semibold text-emerald-700 dark:text-emerald-400">
                                {block.type}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTopicForm((prev) => ({
                                    ...prev,
                                    contentBlocks: prev.contentBlocks.filter(
                                      (_, i) => i !== bIdx
                                    ),
                                  }))
                                }
                                className="text-rose-500 hover:underline"
                              >
                                Remove
                              </button>
                            </div>

                            {(block.type === 'heading' || block.type === 'paragraph') && (
                              <textarea
                                rows={block.type === 'heading' ? 1 : 3}
                                value={block.text || ''}
                                onChange={(e) => {
                                  const next = [...topicForm.contentBlocks];
                                  next[bIdx] = { ...block, text: e.target.value };
                                  setTopicForm({ ...topicForm, contentBlocks: next });
                                }}
                                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                              />
                            )}

                            {block.type === 'bullets' && (
                              <textarea
                                rows={3}
                                placeholder="One bullet point per line"
                                value={(block.items || []).join('\n')}
                                onChange={(e) => {
                                  const next = [...topicForm.contentBlocks];
                                  next[bIdx] = {
                                    ...block,
                                    items: e.target.value.split('\n'),
                                  };
                                  setTopicForm({ ...topicForm, contentBlocks: next });
                                }}
                                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                              />
                            )}

                            {block.type === 'code' && (
                              <div className="space-y-2">
                                <div className="flex gap-2">
                                  <select
                                    value={block.language || 'python'}
                                    onChange={(e) => {
                                      const next = [...topicForm.contentBlocks];
                                      next[bIdx] = { ...block, language: e.target.value };
                                      setTopicForm({ ...topicForm, contentBlocks: next });
                                    }}
                                    className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                  >
                                    <option value="python">Python</option>
                                    <option value="sql">SQL</option>
                                    <option value="javascript">JavaScript</option>
                                    <option value="java">Java</option>
                                    <option value="cpp">C++</option>
                                    <option value="html">HTML5</option>
                                    <option value="css">CSS3</option>
                                  </select>
                                  <input
                                    type="text"
                                    placeholder="Caption"
                                    value={block.caption || ''}
                                    onChange={(e) => {
                                      const next = [...topicForm.contentBlocks];
                                      next[bIdx] = { ...block, caption: e.target.value };
                                      setTopicForm({ ...topicForm, contentBlocks: next });
                                    }}
                                    className="flex-1 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                  />
                                </div>
                                <textarea
                                  rows={4}
                                  value={block.code || ''}
                                  onChange={(e) => {
                                    const next = [...topicForm.contentBlocks];
                                    next[bIdx] = { ...block, code: e.target.value };
                                    setTopicForm({ ...topicForm, contentBlocks: next });
                                  }}
                                  className="w-full px-2.5 py-1.5 font-mono text-xs rounded border border-slate-200 dark:border-slate-800 bg-slate-900 text-emerald-300"
                                />
                              </div>
                            )}

                            {block.type === 'image' && (
                              <div className="grid sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  placeholder="Image URL (/src/assets/... or https://...)"
                                  value={block.imageUrl || ''}
                                  onChange={(e) => {
                                    const next = [...topicForm.contentBlocks];
                                    next[bIdx] = { ...block, imageUrl: e.target.value };
                                    setTopicForm({ ...topicForm, contentBlocks: next });
                                  }}
                                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  placeholder="Image caption"
                                  value={block.caption || ''}
                                  onChange={(e) => {
                                    const next = [...topicForm.contentBlocks];
                                    next[bIdx] = { ...block, caption: e.target.value };
                                    setTopicForm({ ...topicForm, contentBlocks: next });
                                  }}
                                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                />
                              </div>
                            )}

                            {block.type === 'table' && (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  placeholder="Headers separated by |"
                                  value={(block.headers || []).join(' | ')}
                                  onChange={(e) => {
                                    const next = [...topicForm.contentBlocks];
                                    next[bIdx] = {
                                      ...block,
                                      headers: e.target.value.split('|').map((s) => s.trim()),
                                    };
                                    setTopicForm({ ...topicForm, contentBlocks: next });
                                  }}
                                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                />
                                <textarea
                                  rows={3}
                                  placeholder="Rows (one per line, cells separated by |)"
                                  value={(block.rows || []).map((r) => r.join(' | ')).join('\n')}
                                  onChange={(e) => {
                                    const next = [...topicForm.contentBlocks];
                                    next[bIdx] = {
                                      ...block,
                                      rows: e.target.value
                                        .split('\n')
                                        .map((line) => line.split('|').map((c) => c.trim())),
                                    };
                                    setTopicForm({ ...topicForm, contentBlocks: next });
                                  }}
                                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Coding Exercise Editor */}
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <h3 className="font-display text-sm font-bold flex items-center gap-2">
                        <FileCode2 className="w-4 h-4 text-emerald-600" />
                        Interactive Browser Exercise
                      </h3>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold mb-1">
                            Exercise Prompt
                          </label>
                          <input
                            type="text"
                            value={topicForm.exercisePrompt}
                            onChange={(e) =>
                              setTopicForm({ ...topicForm, exercisePrompt: e.target.value })
                            }
                            placeholder="What should the learner build or compute?"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Language</label>
                          <select
                            value={topicForm.exerciseLanguage}
                            onChange={(e) =>
                              setTopicForm({
                                ...topicForm,
                                exerciseLanguage: e.target.value as
                                  | 'python'
                                  | 'sql'
                                  | 'javascript'
                                  | 'java'
                                  | 'cpp'
                                  | 'html'
                                  | 'css',
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                          >
                            <option value="python">Python</option>
                            <option value="sql">SQL</option>
                            <option value="javascript">JavaScript</option>
                            <option value="java">Java</option>
                            <option value="cpp">C++</option>
                            <option value="html">HTML5</option>
                            <option value="css">CSS3</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Starter Code
                          </label>
                          <textarea
                            rows={4}
                            value={topicForm.exerciseStarter}
                            onChange={(e) =>
                              setTopicForm({ ...topicForm, exerciseStarter: e.target.value })
                            }
                            className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Reference Solution Code
                          </label>
                          <textarea
                            rows={4}
                            value={topicForm.exerciseSolution}
                            onChange={(e) =>
                              setTopicForm({ ...topicForm, exerciseSolution: e.target.value })
                            }
                            className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-emerald-300"
                          />
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Step-by-Step Instructions (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={topicForm.exerciseInstructions}
                            onChange={(e) =>
                              setTopicForm({
                                ...topicForm,
                                exerciseInstructions: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Expected Console Output Substrings (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={topicForm.exerciseExpectedOutput}
                            onChange={(e) =>
                              setTopicForm({
                                ...topicForm,
                                exerciseExpectedOutput: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Hint</label>
                        <input
                          type="text"
                          value={topicForm.exerciseHint}
                          onChange={(e) =>
                            setTopicForm({ ...topicForm, exerciseHint: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleAddSubtopic(
                            selectedObjects.course.id,
                            selectedObjects.chapter.id,
                            selectedObjects.topic.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Subtopic
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReindex('topic', selectedObjects.topic.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        Force Reindex Topic
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Subtopic Editor */
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="text-xs text-slate-500">
                      {selectedObjects.topic.title} / Subtopic
                    </span>
                    <h2 className="font-display text-xl font-bold">
                      {selectedObjects.subtopic.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveSubtopic}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Subtopic
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteSubtopic(selectedObjects.subtopic.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg text-rose-600 border border-rose-200 dark:border-rose-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Subtopic Title</label>
                  <input
                    type="text"
                    value={subtopicForm.title}
                    onChange={(e) =>
                      setSubtopicForm({ ...subtopicForm, title: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Detailed Subtopic Explanation
                  </label>
                  <textarea
                    rows={5}
                    value={subtopicForm.explanation}
                    onChange={(e) =>
                      setSubtopicForm({ ...subtopicForm, explanation: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Code Language</label>
                    <select
                      value={subtopicForm.codeLang}
                      onChange={(e) =>
                        setSubtopicForm({
                          ...subtopicForm,
                          codeLang: e.target.value as 'python' | 'sql' | 'javascript' | 'java',
                        })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    >
                      <option value="python">Python</option>
                      <option value="java">Java</option>
                      <option value="sql">SQL</option>
                      <option value="javascript">JavaScript</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      Code Example Caption
                    </label>
                    <input
                      type="text"
                      value={subtopicForm.codeCaption}
                      onChange={(e) =>
                        setSubtopicForm({ ...subtopicForm, codeCaption: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Code Example</label>
                  <textarea
                    rows={4}
                    value={subtopicForm.codeBody}
                    onChange={(e) =>
                      setSubtopicForm({ ...subtopicForm, codeBody: e.target.value })
                    }
                    className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Progressive Hints (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={subtopicForm.hints}
                      onChange={(e) =>
                        setSubtopicForm({ ...subtopicForm, hints: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      External References (Label | https://url per line)
                    </label>
                    <textarea
                      rows={3}
                      value={subtopicForm.referencesText}
                      onChange={(e) =>
                        setSubtopicForm({ ...subtopicForm, referencesText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Reference Solution</label>
                  <textarea
                    rows={3}
                    value={subtopicForm.solution}
                    onChange={(e) =>
                      setSubtopicForm({ ...subtopicForm, solution: e.target.value })
                    }
                    className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-emerald-300"
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: AI KNOWLEDGE CENTER */}
      {tab === 'knowledge' && summary && (
        <div className="space-y-6">
          {/* Knowledge Center Top Status Bar */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display text-lg font-bold">
                  AI Knowledge Center (RAG Vector Index)
                </h2>
                <span className="text-xs font-mono uppercase text-emerald-700 dark:text-emerald-400">
                  · {summary.currentStatus}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Last synchronization:{' '}
                {summary.lastSynchronization
                  ? new Date(summary.lastSynchronization).toLocaleString()
                  : 'Pending initial indexing'}{' '}
                · Active knowledge chunks: {summary.activeKnowledgeChunks}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleReindex('all', 'all')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reindex Entire Curriculum
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Approved Topics', value: summary.publishedTopics },
              { label: 'Indexed (Synced)', value: summary.indexedTopics },
              { label: 'Pending / Processing', value: summary.pendingTopics + summary.processingTopics },
              { label: 'Failed Topics', value: summary.failedTopics },
              { label: 'Outdated Entries', value: summary.outdatedTopics },
              { label: 'Active Vector Chunks', value: summary.activeKnowledgeChunks },
            ].map((m) => (
              <div
                key={m.label}
                className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl"
              >
                <div className="text-xs text-slate-500">{m.label}</div>
                <div className="font-display text-2xl font-bold tabular-nums mt-1">
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {/* Per-Topic Revision & Sync Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Topic Indexing & Revision Matrix
              </h3>
              <span className="text-xs text-slate-500">
                Topics never show Synced until chunks and embeddings finish committing.
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                    <th className="px-4 py-3 font-semibold">Course / Topic</th>
                    <th className="px-4 py-3 font-semibold">Curriculum Status</th>
                    <th className="px-4 py-3 font-semibold">AI Sync Status</th>
                    <th className="px-4 py-3 font-semibold">AI Active Rev</th>
                    <th className="px-4 py-3 font-semibold">Chunks</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {knowledgeTopics.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {t.title}
                        </div>
                        <div className="text-slate-500">
                          {t.courseTitle} › {t.chapterTitle}
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize font-mono">{t.status}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono font-semibold uppercase ${
                            SYNC_STATUS_STYLES[t.syncStatus] || ''
                          }`}
                        >
                          {t.syncStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        v{t.syncedRevisionNumber} / v{t.currentRevisionNumber}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">{t.activeChunks}</td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {t.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => handleReindex('topic', t.id)}
                            className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
                          >
                            Reindex Topic
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sync Job History & Failure Inspector */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base font-bold">
                Synchronization Job History & Error Log
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {syncJobs.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No sync jobs recorded yet.</p>
              ) : (
                syncJobs.map((job) => (
                  <div
                    key={job.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {job.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : job.status === 'failed' ? (
                          <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-[#B91C1C] dark:text-[#F87171]" />
                        )}
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {job.targetTitle || job.targetId}
                        </span>
                        <span className="font-mono uppercase text-slate-500">
                          {job.eventType} · {job.status}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          attempts {job.attempts}/{job.maxAttempts} · {job.chunksIndexed} chunks
                        </span>
                      </div>
                      {job.lastError && (
                        <p className="text-rose-600 dark:text-rose-400 font-mono">
                          Error: {job.lastError}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-slate-400 font-mono">
                        {new Date(job.updatedAt).toLocaleTimeString()}
                      </span>
                      {(job.status === 'failed' || job.status === 'retrying') && (
                        <button
                          type="button"
                          onClick={() => handleRetryJob(job.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-600 text-emerald-700 dark:text-emerald-400 font-semibold"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: OWNER-ONLY AI DIAGNOSTICS */}
      {tab === 'diagnostics' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Owner-Only System Health & Telemetry
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                AI Teaching Agent Diagnostics
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Monitors provider configuration, active model, vector knowledge retrieval, response latency, and teaching request errors. API keys are never exposed.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={diagnosticsLoading}
                onClick={() => loadDiagnostics(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${diagnosticsLoading ? 'animate-spin' : ''}`} />
                Reload Status
              </button>
              <button
                type="button"
                disabled={probingAi}
                onClick={() => loadDiagnostics(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Activity className="w-3.5 h-3.5" />
                {probingAi ? 'Running Live Probe...' : 'Run Live AI Probe'}
              </button>
            </div>
          </div>

          {diagnostics ? (
            <>
              {/* 6 Health Checks */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    label: 'AI Provider Configured',
                    ok: diagnostics.checks.providerConfigured,
                    detail: 'Server-side Gemini API credentials active (key never exposed to client)',
                  },
                  {
                    label: 'Backend Reachable',
                    ok: diagnostics.checks.backendReachable,
                    detail: `Avg latency: ${diagnostics.metrics.avgLatencyMs}ms across recent calls`,
                  },
                  {
                    label: 'Teaching Endpoint Working',
                    ok: diagnostics.checks.teachingEndpointWorking,
                    detail: diagnostics.liveProbe.ran
                      ? `Live probe: ${diagnostics.liveProbe.ok ? 'OK' : 'FAIL'} (${diagnostics.liveProbe.responseTimeMs ?? 0}ms)`
                      : `${diagnostics.metrics.recentSuccesses} recent successes · ${diagnostics.metrics.recentErrors} errors`,
                  },
                  {
                    label: 'Knowledge Retrieval Working',
                    ok: diagnostics.checks.knowledgeRetrieval,
                    detail: `${diagnostics.metrics.activeKnowledgeChunks} active chunks · ${diagnostics.metrics.indexedTopics}/${diagnostics.metrics.publishedTopics} indexed topics`,
                  },
                  {
                    label: 'Model Response Valid',
                    ok: diagnostics.checks.modelResponseValid,
                    detail: diagnostics.liveProbe.errorCategory
                      ? `Last probe issue (${diagnostics.liveProbe.errorCategory}): ${diagnostics.liveProbe.message || ''}`
                      : 'Responses pass schema, non-empty markdown, and grounding checks',
                  },
                  {
                    label: 'Database Persistence Working',
                    ok: diagnostics.checks.databasePersistence,
                    detail: `${diagnostics.telemetry.length} recent teaching events stored`,
                  },
                ].map((check) => (
                  <div
                    key={check.label}
                    className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {check.label}
                      </span>
                      <span
                        className={`text-[11px] font-mono font-bold uppercase ${
                          check.ok
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {check.ok ? 'HEALTHY' : 'ATTENTION'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {check.detail}
                    </p>
                  </div>
                ))}
              </div>

              {/* Recent AI Teaching Telemetry */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">
                    Recent AI Teaching Requests (Telemetry)
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">
                    {diagnostics.telemetry.length} recorded requests
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                        <th className="px-4 py-3 font-semibold">Request ID</th>
                        <th className="px-4 py-3 font-semibold">Topic / Stage</th>
                        <th className="px-4 py-3 font-semibold">Mode</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Latency</th>
                        <th className="px-4 py-3 font-semibold">Error Category</th>
                        <th className="px-4 py-3 font-semibold">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {diagnostics.telemetry.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-slate-500 text-center">
                            No AI teaching requests recorded yet. Start a lesson to populate telemetry.
                          </td>
                        </tr>
                      ) : (
                        diagnostics.telemetry.map((row) => (
                          <tr key={row.id}>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                              {row.requestId}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="font-medium text-slate-900 dark:text-white">
                                {row.topicId || '—'}
                              </div>
                              <div className="text-slate-500 font-mono text-[11px]">
                                Stage {row.stageNumber ?? '—'}
                              </div>
                            </td>
                            <td className="px-4 py-2.5 font-mono">{row.mode}</td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`font-mono font-semibold uppercase ${
                                  row.status === 'ok'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-mono tabular-nums">
                              {row.responseTimeMs}ms
                              {row.retryCount > 0 && (
                                <span className="text-[#B91C1C] dark:text-[#F87171] ml-1">({row.retryCount}r)</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-rose-600 dark:text-rose-400">
                              {row.errorCategory || '—'}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">
                              {new Date(row.createdAt).toLocaleTimeString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">
              Loading AI diagnostics...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
