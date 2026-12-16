import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Cloud,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteSubjectDocFromFirestore,
  getSubjectDocWithTopics,
  listSubjectDocs,
  parseSubjectDocument,
  saveSubjectDocToFirestore,
  syncSubjectDocToAiTeacher,
  toSafeFirestoreId,
  type ParsedSubjectTopic,
  type SubjectDocRecord,
  type SubjectDocSyncResponse,
} from '../lib/subjectDocs';
import type { CurriculumCourse, DifficultyLevel } from '../lib/api';
import { auth, formatFriendlyError } from '../lib/firebase';
import { buildPythonMasteryGuideMarkdown } from '../../shared/python-mastery-guide';

interface SubjectDocsManagerProps {
  existingCourses: CurriculumCourse[];
  onSynced: () => Promise<void>;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function SubjectDocsManager({
  existingCourses,
  onSynced,
  showToast,
}: SubjectDocsManagerProps) {
  const [docs, setDocs] = useState<SubjectDocRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<SubjectDocSyncResponse | null>(null);

  // Active editor fields
  const [activeSubjectId, setActiveSubjectId] = useState<string>('');
  const [title, setTitle] = useState('Python Programming Masterclass');
  const [category, setCategory] = useState('Python');
  const [technology, setTechnology] = useState('Python');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Beginner');
  const [description, setDescription] = useState('');
  const [targetCourseId, setTargetCourseId] = useState<string>('python-masterclass');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [rawDocument, setRawDocument] = useState('');
  const [manualTopics, setManualTopics] = useState<ParsedSubjectTopic[] | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedTopics = useMemo(() => {
    if (manualTopics) return manualTopics;
    return parseSubjectDocument(rawDocument, difficulty);
  }, [manualTopics, rawDocument, difficulty]);

  const chapterGroups = useMemo(() => {
    const map = new Map<number, { chapterIndex: number; chapterTitle: string; topics: { topic: ParsedSubjectTopic; flatIndex: number }[] }>();
    parsedTopics.forEach((topic, flatIndex) => {
      const existing = map.get(topic.chapterIndex);
      if (!existing) {
        map.set(topic.chapterIndex, {
          chapterIndex: topic.chapterIndex,
          chapterTitle: topic.chapterTitle,
          topics: [{ topic, flatIndex }],
        });
      } else {
        existing.topics.push({ topic, flatIndex });
      }
    });
    return [...map.values()].sort((a, b) => a.chapterIndex - b.chapterIndex);
  }, [parsedTopics]);

  const loadDocs = useCallback(async () => {
    if (!auth.currentUser) {
      setLoadingDocs(false);
      return;
    }
    setLoadingDocs(true);
    try {
      const items = await listSubjectDocs(true);
      setDocs(items);
    } catch (err) {
      showToast(
        formatFriendlyError(err, 'Unable to load Subject Docs from Firestore.'),
        'error'
      );
    } finally {
      setLoadingDocs(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleSelectSavedDoc = async (subjectId: string) => {
    try {
      const loaded = await getSubjectDocWithTopics(subjectId);
      if (!loaded) {
        showToast('Subject doc not found in Firestore.', 'error');
        return;
      }
      setActiveSubjectId(loaded.subject.subjectId);
      setTitle(loaded.subject.title);
      setCategory(loaded.subject.category);
      setTechnology(loaded.subject.technology);
      setDifficulty(loaded.subject.difficulty);
      setDescription(loaded.subject.description);
      setTargetCourseId(loaded.subject.courseId);
      setStatus(loaded.subject.status);
      setRawDocument(loaded.subject.rawDocument);
      setManualTopics(loaded.topics.length > 0 ? loaded.topics : null);
      setLastSync(null);
    } catch (err) {
      showToast(formatFriendlyError(err, 'Failed to open subject doc.'), 'error');
    }
  };

  const handleStartNew = () => {
    setActiveSubjectId('');
    setTitle('');
    setCategory('Python');
    setTechnology('Python');
    setDifficulty('Beginner');
    setDescription('');
    setTargetCourseId('__new__');
    setStatus('published');
    setRawDocument('');
    setManualTopics(null);
    setLastSync(null);
  };

  const handleRawChange = (val: string) => {
    setRawDocument(val);
    setManualTopics(null); // Re-parse live in exact document order
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text.trim()) {
        handleRawChange(text);
        if (!title.trim()) {
          const baseName = file.name.replace(/\.(md|txt|markdown)$/i, '').replace(/[-_]+/g, ' ');
          setTitle(baseName);
        }
        showToast(`Loaded "${file.name}" (${text.length.toLocaleString()} characters).`, 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const moveTopic = (flatIndex: number, direction: -1 | 1) => {
    const list = [...parsedTopics];
    const targetIdx = flatIndex + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const current = list[flatIndex];
    const neighbor = list[targetIdx];

    // Swap positions and keep chapter metadata aligned cleanly
    list[flatIndex] = {
      ...neighbor,
      chapterIndex: current.chapterIndex,
      chapterTitle: current.chapterTitle,
    };
    list[targetIdx] = {
      ...current,
      chapterIndex: neighbor.chapterIndex,
      chapterTitle: neighbor.chapterTitle,
    };

    // Recompute topicIndex cleanly within each chapter
    const counters = new Map<number, number>();
    const reindexed = list.map((t) => {
      const idx = counters.get(t.chapterIndex) ?? 0;
      counters.set(t.chapterIndex, idx + 1);
      return { ...t, topicIndex: idx };
    });
    setManualTopics(reindexed);
  };

  const handleSaveAndSync = async () => {
    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      showToast('Please enter a subject title (at least 2 characters).', 'error');
      return;
    }
    if (parsedTopics.length === 0) {
      showToast('Paste or upload a subject document with at least one topic first.', 'error');
      return;
    }

    setSaving(true);
    try {
      const existingTarget =
        targetCourseId !== '__new__'
          ? existingCourses.find((c) => c.id === targetCourseId)
          : undefined;

      const resolvedCourseId = existingTarget
        ? existingTarget.id
        : toSafeFirestoreId(activeSubjectId || cleanTitle, 'subject');
      const resolvedSlug = existingTarget
        ? existingTarget.slug
        : toSafeFirestoreId(cleanTitle, resolvedCourseId);
      const resolvedSubjectId = activeSubjectId || resolvedCourseId;

      // 1. Save permanently to Free Firebase Firestore DB (/subject_docs + /topics subcollection)
      const savedDoc = await saveSubjectDocToFirestore({
        subjectId: resolvedSubjectId,
        slug: resolvedSlug,
        title: cleanTitle,
        category: category.trim() || 'Python',
        technology: technology.trim() || category.trim() || 'Python',
        difficulty,
        description:
          description.trim() ||
          `Official ${cleanTitle} curriculum (${chapterGroups.length} chapters, ${parsedTopics.length} topics) taught step by step by the AI Teacher.`,
        rawDocument,
        status,
        courseId: resolvedCourseId,
        topics: parsedTopics,
      });

      // 2. Push ordered chapters & topics directly into live curriculum & AI Teacher Knowledge Base
      const syncResult = await syncSubjectDocToAiTeacher({
        subject: savedDoc,
        topics: parsedTopics,
      });

      setActiveSubjectId(savedDoc.subjectId);
      setTargetCourseId(syncResult.courseId);
      setLastSync(syncResult);

      await Promise.all([loadDocs(), onSynced()]);
      showToast(
        `Saved "${cleanTitle}" to Cloud Firestore DB & synced ${syncResult.topicsSynced} ordered topics to the AI Teacher.`,
        'success'
      );
    } catch (err) {
      showToast(
        formatFriendlyError(err, 'Failed to save subject document.'),
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResyncSavedDoc = async (subjectId: string) => {
    setSaving(true);
    try {
      const loaded = await getSubjectDocWithTopics(subjectId);
      if (!loaded || loaded.topics.length === 0) {
        showToast('No topics found in this Firestore subject doc.', 'error');
        return;
      }
      const syncResult = await syncSubjectDocToAiTeacher({
        subject: loaded.subject,
        topics: loaded.topics,
      });
      setLastSync(syncResult);
      await onSynced();
      showToast(
        `Re-synced "${loaded.subject.title}" (${syncResult.topicsSynced} topics) to the AI Teacher.`,
        'success'
      );
    } catch (err) {
      showToast(formatFriendlyError(err, 'Re-sync failed.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSavedDoc = async (subjectId: string, docTitle: string) => {
    setDeletingId(subjectId);
    try {
      await deleteSubjectDocFromFirestore(subjectId);
      if (activeSubjectId === subjectId) {
        handleStartNew();
      }
      await loadDocs();
      showToast(`Deleted "${docTitle}" from Firestore.`, 'info');
    } catch (err) {
      showToast(formatFriendlyError(err, 'Delete failed.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT: SAVED SUBJECT DOCS IN FIRESTORE */}
      <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Cloud className="w-3.5 h-3.5" />
              Free Cloud Database (Firestore)
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
              Stored Subject Docs
            </h2>
          </div>
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Each subject document you save is stored permanently in your free Firestore database and automatically powers the AI Teacher in your exact topic order.
        </p>

        {loadingDocs ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            Loading stored subject docs...
          </div>
        ) : docs.length === 0 ? (
          <div className="p-4 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
            <FileText className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No subject docs stored in Firestore yet. Paste or upload your first subject doc on the right.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {docs.map((item) => {
              const isSelected = activeSubjectId === item.subjectId;
              return (
                <div
                  key={item.subjectId}
                  className={`p-3.5 rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectSavedDoc(item.subjectId)}
                    className="w-full text-left space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wide ${
                          item.status === 'published'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {item.technology} · {item.chapterCount} chapters · {item.topicCount} topics
                    </div>
                  </button>

                  <div className="flex items-center gap-2 pt-2.5 mt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleResyncSavedDoc(item.subjectId)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Sync to AI
                    </button>
                    <Link
                      to={`/courses/${item.slug}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:underline ml-auto"
                    >
                      Open Course
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === item.subjectId}
                      onClick={() => handleDeleteSavedDoc(item.subjectId, item.title)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>

      {/* RIGHT: SUBJECT DOC EDITOR + LIVE ORDERED PREVIEW */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {activeSubjectId ? 'Edit Subject Curriculum Document' : 'Upload or Paste Subject Document'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Use <code className="font-mono"># Chapter</code> and <code className="font-mono">## Topic</code> headings, or a simple numbered list (<code className="font-mono">1. Topic</code>). The AI Teacher teaches strictly in your exact order.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.txt,.markdown"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload .md / .txt
              </button>
              <button
                type="button"
                onClick={() => {
                  setTitle('Python Programming Masterclass');
                  setCategory('Python');
                  setTechnology('Python');
                  setDifficulty('Beginner');
                  setTargetCourseId('python-masterclass');
                  setDescription(
                    'Complete 22-chapter, 150-topic Python Mastery Guide covering Basics, Strings, Collections, Control Flow, Functions, OOP, Files, Turtle, Tkinter, Matplotlib, NumPy/Pandas/SciPy, ML, DSA, Databases, and Reference.'
                  );
                  handleRawChange(buildPythonMasteryGuideMarkdown());
                  showToast(
                    'Loaded full 22-chapter Python Mastery Guide (150 topics). Click "Save to Cloud DB & Teach with AI" to store it in Firestore.',
                    'success'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Load Python Mastery Guide (PDF)
              </button>
            </div>
          </div>

          {/* Subject Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject / Course Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Python Programming Masterclass"
                maxLength={160}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target Course
              </label>
              <select
                value={targetCourseId}
                onChange={(e) => {
                  const val = e.target.value;
                  setTargetCourseId(val);
                  const found = existingCourses.find((c) => c.id === val);
                  if (found) {
                    setTitle(found.title);
                    setCategory(found.category);
                    setTechnology(found.technology);
                    setDifficulty(found.difficulty);
                  }
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="__new__">+ Create New Course</option>
                {existingCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Replace: {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Technology / Language
              </label>
              <input
                type="text"
                value={technology}
                onChange={(e) => {
                  setTechnology(e.target.value);
                  setCategory(e.target.value);
                }}
                placeholder="Python, SQL, JS..."
                maxLength={80}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Visibility Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="published">Published (Live for AI Teacher)</option>
                <option value="draft">Draft (Admin Only)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Short Summary (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief course summary"
                maxLength={1000}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Document Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Subject Teaching Document (Markdown or Plain Text)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {rawDocument.length.toLocaleString()} / 120,000 chars · {parsedTopics.length} topics detected
              </span>
            </div>
            <textarea
              value={rawDocument}
              onChange={(e) => handleRawChange(e.target.value)}
              rows={13}
              maxLength={120000}
              placeholder={`Paste your clear subject document here...\n\nExample:\n# Chapter 1: Introduction to Python\n## Topic 1: What is Python\nExplain Python clearly...\n\n## Topic 2: Variables\nVariables store data...`}
              className="w-full px-3.5 py-3 text-sm font-mono leading-relaxed rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
            />
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Saves permanently to Firestore <code className="font-mono">/subject_docs</code> and updates the AI Teacher immediately.
            </div>
            <button
              type="button"
              disabled={saving || parsedTopics.length === 0 || title.trim().length < 2}
              onClick={handleSaveAndSync}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving & Syncing AI...
                </>
              ) : (
                <>
                  <Cloud className="w-4 h-4" />
                  Save to Cloud DB & Teach with AI
                </>
              )}
            </button>
          </div>

          {/* Sync Confirmation Banner */}
          {lastSync && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div className="text-xs text-emerald-900 dark:text-emerald-200">
                  <div className="font-semibold">
                    Stored in Firestore & Ready for AI Teaching
                  </div>
                  <div className="opacity-85 mt-0.5">
                    {lastSync.chaptersSynced} chapters · {lastSync.topicsSynced} ordered topics · {lastSync.chunksIndexed} knowledge chunks indexed.
                  </div>
                </div>
              </div>
              {lastSync.firstTopicId && (
                <Link
                  to={`/learn/${lastSync.courseSlug}/${lastSync.firstTopicId}`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Start AI Teaching (Topic 1)
                </Link>
              )}
            </div>
          )}
        </div>

        {/* LIVE TEACHING ORDER PREVIEW */}
        {parsedTopics.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  AI Teaching Order Preview ({chapterGroups.length} Chapters · {parsedTopics.length} Topics)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The AI Teacher will follow this exact sequence from Topic 1 to Topic {parsedTopics.length}.
                </p>
              </div>
            </div>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
              {chapterGroups.map((ch) => (
                <div key={ch.chapterIndex} className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {ch.chapterTitle}
                  </div>
                  <div className="space-y-1.5">
                    {ch.topics.map(({ topic, flatIndex }) => (
                      <div
                        key={`${topic.topicId}-${flatIndex}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            <span className="font-mono text-xs text-slate-400 mr-2">
                              {flatIndex + 1}.
                            </span>
                            {topic.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {topic.summary}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={flatIndex === 0}
                            onClick={() => moveTopic(flatIndex, -1)}
                            title="Move up"
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={flatIndex === parsedTopics.length - 1}
                            onClick={() => moveTopic(flatIndex, 1)}
                            title="Move down"
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
