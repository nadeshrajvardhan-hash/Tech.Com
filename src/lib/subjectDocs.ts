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
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { apiRequest, type DifficultyLevel } from './api';

export interface SubjectDocRecord {
  subjectId: string;
  slug: string;
  title: string;
  category: string;
  technology: string;
  difficulty: DifficultyLevel;
  description: string;
  rawDocument: string;
  chapterCount: number;
  topicCount: number;
  status: 'draft' | 'published';
  courseId: string;
  updatedBy: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface ParsedSubjectTopic {
  topicId: string;
  chapterIndex: number;
  chapterTitle: string;
  topicIndex: number;
  title: string;
  summary: string;
  content: string;
  codeExample: string;
  difficulty: DifficultyLevel;
}

export interface SubjectDocSyncResponse {
  courseId: string;
  courseSlug: string;
  chaptersSynced: number;
  topicsSynced: number;
  chunksIndexed: number;
  firstTopicId: string | null;
}

// Blueprint pattern & length guards (verbatim from firebase-blueprint.json)
const ID_SAFE_REGEX = /[^a-zA-Z0-9_-]+/g;

export function toSafeFirestoreId(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(ID_SAFE_REGEX, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || fallback;
}

function extractFirstCodeBlock(text: string): string {
  const match = text.match(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/);
  return match ? match[1].trim().slice(0, 8000) : '';
}

function summarizeBody(title: string, body: string): string {
  const plain = body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#+\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return `Learn ${title} step by step with guided AI explanations and examples.`;
  return plain.slice(0, 260);
}

/**
 * Parses any clear subject document (Markdown headings, "Chapter 1:" blocks,
 * or numbered/bulleted topic lists) into ordered chapters & topics while
 * strictly preserving the author's exact sequence.
 */
export function parseSubjectDocument(
  rawDoc: string,
  defaultDifficulty: DifficultyLevel = 'Beginner'
): ParsedSubjectTopic[] {
  const normalized = rawDoc.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const hasH1 = lines.some((l) => /^#\s+/.test(l.trim()));
  const hasH2 = lines.some((l) => /^##\s+/.test(l.trim()));
  const hasChapterKeyword = lines.some((l) =>
    /^(?:#{1,3}\s+)?(?:chapter|module|unit|section|part)\s+\d*[:.\-–]?\s+/i.test(l.trim())
  );

  type DraftTopic = {
    chapterIndex: number;
    chapterTitle: string;
    title: string;
    bodyLines: string[];
  };

  const drafts: DraftTopic[] = [];
  let currentChapterIndex = 0;
  let currentChapterTitle = 'Chapter 1: Core Foundations';
  let sawAnyChapter = false;
  let activeTopic: DraftTopic | null = null;
  let inCodeFence = false;

  const commitTopic = () => {
    if (activeTopic && activeTopic.title.trim()) {
      drafts.push(activeTopic);
    }
    activeTopic = null;
  };

  const chapterPattern =
    /^(?:#{1,3}\s+)?(?:chapter|module|unit|section|part)\s*\d*\s*[:.\-–]?\s*(.+)$/i;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      if (activeTopic) activeTopic.bodyLines.push(rawLine);
      continue;
    }

    if (inCodeFence) {
      if (activeTopic) activeTopic.bodyLines.push(rawLine);
      continue;
    }

    // 1. Explicit Chapter/Module/Unit heading OR H1 when document uses H1+H2 hierarchy
    const chapterMatch = trimmed.match(chapterPattern);
    const isH1Chapter = hasH1 && hasH2 && /^#\s+(.+)$/.test(trimmed);

    if (isH1Chapter || (chapterMatch && !/^\d+\.\d+/.test(trimmed))) {
      commitTopic();
      const label = isH1Chapter
        ? trimmed.replace(/^#\s+/, '').trim()
        : trimmed.replace(/^#{1,3}\s+/, '').trim();
      if (sawAnyChapter) {
        currentChapterIndex += 1;
      }
      sawAnyChapter = true;
      currentChapterTitle = label.slice(0, 160);
      continue;
    }

    // 2. Markdown topic heading (## or ###, or # if no ## exists)
    const mdTopicMatch = hasH1 && hasH2
      ? trimmed.match(/^#{2,3}\s+(.+)$/)
      : trimmed.match(/^#{1,3}\s+(.+)$/);

    if (mdTopicMatch) {
      commitTopic();
      activeTopic = {
        chapterIndex: currentChapterIndex,
        chapterTitle: currentChapterTitle,
        title: mdTopicMatch[1].replace(/^\d+(?:\.\d+)*[.)]\s*/, '').trim().slice(0, 160),
        bodyLines: [],
      };
      continue;
    }

    // 3. Numbered or bulleted topic line (when no H2 headings or under a Chapter heading)
    const numberedMatch = trimmed.match(/^(\d+(?:\.\d+)*)[.)]\s+(.+)$/);
    const bulletTopicMatch: RegExpMatchArray | null =
      !activeTopic || (hasChapterKeyword && !hasH2)
        ? trimmed.match(/^[-*•]\s+(.+)$/)
        : null;

    if (numberedMatch && (!hasH2 || !activeTopic)) {
      const candidate = numberedMatch[2].trim();
      // Treat as a new topic if it looks like a topic heading (not a huge multi-sentence paragraph)
      if (candidate.length <= 140) {
        commitTopic();
        // Support "Topic Title: short description" or "Topic Title - short description"
        const splitIdx = candidate.search(/\s+[-–—:]\s+/);
        if (splitIdx > 2 && splitIdx < 90) {
          const titlePart = candidate.slice(0, splitIdx).trim();
          const descPart = candidate.slice(splitIdx).replace(/^\s+[-–—:]\s+/, '').trim();
          activeTopic = {
            chapterIndex: currentChapterIndex,
            chapterTitle: currentChapterTitle,
            title: titlePart.slice(0, 160),
            bodyLines: descPart ? [descPart] : [],
          };
        } else {
          activeTopic = {
            chapterIndex: currentChapterIndex,
            chapterTitle: currentChapterTitle,
            title: candidate.slice(0, 160),
            bodyLines: [],
          };
        }
        continue;
      }
    } else if (bulletTopicMatch && !hasH2 && bulletTopicMatch[1].trim().length <= 130) {
      const candidate = bulletTopicMatch[1].trim();
      commitTopic();
      activeTopic = {
        chapterIndex: currentChapterIndex,
        chapterTitle: currentChapterTitle,
        title: candidate.slice(0, 160),
        bodyLines: [],
      };
      continue;
    }

    // 4. Otherwise append line as content for the active topic
    if (activeTopic) {
      activeTopic.bodyLines.push(rawLine);
    } else if (trimmed.length > 0 && !hasH1 && !hasH2) {
      // Plain line-by-line topic list fallback
      activeTopic = {
        chapterIndex: currentChapterIndex,
        chapterTitle: currentChapterTitle,
        title: trimmed.slice(0, 160),
        bodyLines: [],
      };
      commitTopic();
    }
  }
  commitTopic();

  // Deduplicate IDs and enforce strict firebase-blueprint.json bounds
  const perChapterCounters = new Map<number, number>();
  return drafts.slice(0, 250).map((d, globalIdx) => {
    const tIdx = perChapterCounters.get(d.chapterIndex) ?? 0;
    perChapterCounters.set(d.chapterIndex, tIdx + 1);

    const bodyText = d.bodyLines.join('\n').trim().slice(0, 30000);
    const codeExample = extractFirstCodeBlock(bodyText);
    const title = d.title.trim().slice(0, 160) || `Topic ${globalIdx + 1}`;
    const content =
      bodyText ||
      `Teach ${title} clearly from first principles, covering intuition, syntax, common mistakes, and a runnable practical example.`;
    const summary = summarizeBody(title, bodyText).slice(0, 600);
    const topicId = toSafeFirestoreId(
      `t${String(globalIdx + 1).padStart(3, '0')}-${title.slice(0, 48)}`,
      `topic-${globalIdx + 1}`
    );

    return {
      topicId,
      chapterIndex: Math.min(100, d.chapterIndex),
      chapterTitle: d.chapterTitle.slice(0, 160) || `Chapter ${d.chapterIndex + 1}`,
      topicIndex: Math.min(250, tIdx),
      title,
      summary,
      content,
      codeExample,
      difficulty: defaultDifficulty,
    };
  });
}

export async function listSubjectDocs(isAdmin: boolean): Promise<SubjectDocRecord[]> {
  const colPath = 'subject_docs';
  try {
    const q = isAdmin
      ? query(collection(db, colPath), limit(40))
      : query(collection(db, colPath), where('status', '==', 'published'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as SubjectDocRecord),
      subjectId: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function getSubjectDocWithTopics(
  subjectId: string
): Promise<{ subject: SubjectDocRecord; topics: ParsedSubjectTopic[] } | null> {
  const safeId = toSafeFirestoreId(subjectId);
  const docPath = `subject_docs/${safeId}`;
  const topicsPath = `${docPath}/topics`;
  try {
    const parentSnap = await getDoc(doc(db, 'subject_docs', safeId));
    if (!parentSnap.exists()) return null;

    const topicsSnap = await getDocs(query(collection(db, topicsPath), limit(250)));
    const topics: ParsedSubjectTopic[] = topicsSnap.docs
      .map((tDoc) => {
        const d = tDoc.data();
        return {
          topicId: String(d.topicId || tDoc.id),
          chapterIndex: Number(d.chapterIndex || 0),
          chapterTitle: String(d.chapterTitle || 'Chapter 1'),
          topicIndex: Number(d.topicIndex || 0),
          title: String(d.title || 'Untitled Topic'),
          summary: String(d.summary || ''),
          content: String(d.content || ''),
          codeExample: String(d.codeExample || ''),
          difficulty: (d.difficulty as DifficultyLevel) || 'Beginner',
        };
      })
      .sort((a, b) =>
        a.chapterIndex !== b.chapterIndex
          ? a.chapterIndex - b.chapterIndex
          : a.topicIndex - b.topicIndex
      );

    return {
      subject: { ...(parentSnap.data() as SubjectDocRecord), subjectId: parentSnap.id },
      topics,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveSubjectDocToFirestore(params: {
  subjectId: string;
  slug: string;
  title: string;
  category: string;
  technology: string;
  difficulty: DifficultyLevel;
  description: string;
  rawDocument: string;
  status: 'draft' | 'published';
  courseId: string;
  topics: ParsedSubjectTopic[];
}): Promise<SubjectDocRecord> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with your admin Google account before saving to Firestore.');
  }

  const subjectId = toSafeFirestoreId(params.subjectId || params.title, 'subject');
  const slug = toSafeFirestoreId(params.slug || subjectId, subjectId);
  const courseId = toSafeFirestoreId(params.courseId || subjectId, subjectId);
  const title = params.title.trim().slice(0, 160);
  if (title.length < 2) {
    throw new Error('Subject title must be at least 2 characters.');
  }

  const boundedTopics = params.topics.slice(0, 250).map((t, idx) => ({
    topicId: toSafeFirestoreId(t.topicId || `t-${idx + 1}`, `t-${idx + 1}`),
    chapterIndex: Math.max(0, Math.min(100, Math.floor(t.chapterIndex))),
    chapterTitle: (t.chapterTitle || 'Chapter 1').trim().slice(0, 160) || 'Chapter 1',
    topicIndex: Math.max(0, Math.min(250, Math.floor(t.topicIndex))),
    title: (t.title || `Topic ${idx + 1}`).trim().slice(0, 160) || `Topic ${idx + 1}`,
    summary: (t.summary || '').trim().slice(0, 600),
    content: (t.content || '').trim().slice(0, 30000),
    codeExample: (t.codeExample || '').trim().slice(0, 8000),
    difficulty: (t.difficulty || params.difficulty || 'Beginner') as DifficultyLevel,
  }));

  const uniqueChapters = new Set(boundedTopics.map((t) => t.chapterIndex));
  const docPath = `subject_docs/${subjectId}`;
  const parentRef = doc(db, 'subject_docs', subjectId);

  try {
    const existingParent = await getDoc(parentRef);
    const existingTopicsSnap = existingParent.exists()
      ? await getDocs(query(collection(db, `${docPath}/topics`), limit(250)))
      : null;

    const existingTopicIds = new Set(existingTopicsSnap?.docs.map((d) => d.id) || []);
    const incomingTopicIds = new Set(boundedTopics.map((t) => t.topicId));
    const staleTopicIds = [...existingTopicIds].filter((id) => !incomingTopicIds.has(id));

    const parentPayload = {
      subjectId,
      slug,
      title,
      category: (params.category || 'Python').trim().slice(0, 80) || 'Python',
      technology: (params.technology || params.category || 'Python').trim().slice(0, 80) || 'Python',
      difficulty: params.difficulty || 'Beginner',
      description: (params.description || '').trim().slice(0, 1000),
      rawDocument: params.rawDocument.slice(0, 120000),
      chapterCount: Math.min(100, uniqueChapters.size),
      topicCount: boundedTopics.length,
      status: params.status === 'draft' ? 'draft' : 'published',
      courseId,
      updatedBy: uid,
      createdAt: existingParent.exists()
        ? existingParent.data().createdAt
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // 1. Commit parent subject_docs/{subjectId} FIRST so exists/existsAfter passes for every topic batch
    if (existingParent.exists()) {
      await updateDoc(parentRef, {
        slug: parentPayload.slug,
        title: parentPayload.title,
        category: parentPayload.category,
        technology: parentPayload.technology,
        difficulty: parentPayload.difficulty,
        description: parentPayload.description,
        rawDocument: parentPayload.rawDocument,
        chapterCount: parentPayload.chapterCount,
        topicCount: parentPayload.topicCount,
        status: parentPayload.status,
        courseId: parentPayload.courseId,
        updatedBy: parentPayload.updatedBy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(parentRef, parentPayload);
    }

    // 2. Commit topics in small batches (<= 8 writes per batch) to stay strictly below
    // Firestore's hard limit of 20 total get()/exists()/existsAfter() rule calls per batch.
    const TOPIC_BATCH_SIZE = 8;
    for (let i = 0; i < boundedTopics.length; i += TOPIC_BATCH_SIZE) {
      const batch = writeBatch(db);
      const slice = boundedTopics.slice(i, i + TOPIC_BATCH_SIZE);
      for (const t of slice) {
        const tRef = doc(db, `${docPath}/topics`, t.topicId);
        if (existingTopicIds.has(t.topicId)) {
          batch.update(tRef, {
            chapterIndex: t.chapterIndex,
            chapterTitle: t.chapterTitle,
            topicIndex: t.topicIndex,
            title: t.title,
            summary: t.summary,
            content: t.content,
            codeExample: t.codeExample,
            difficulty: t.difficulty,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(tRef, {
            topicId: t.topicId,
            subjectId,
            chapterIndex: t.chapterIndex,
            chapterTitle: t.chapterTitle,
            topicIndex: t.topicIndex,
            title: t.title,
            summary: t.summary,
            content: t.content,
            codeExample: t.codeExample,
            difficulty: t.difficulty,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
    }

    // 3. Delete removed topics in safe batches (<= 15 deletes per batch for RBAC lookup limit)
    const DELETE_BATCH_SIZE = 15;
    for (let i = 0; i < staleTopicIds.length; i += DELETE_BATCH_SIZE) {
      const delBatch = writeBatch(db);
      staleTopicIds.slice(i, i + DELETE_BATCH_SIZE).forEach((id) => {
        delBatch.delete(doc(db, `${docPath}/topics`, id));
      });
      await delBatch.commit();
    }

    return {
      subjectId,
      slug,
      title,
      category: parentPayload.category,
      technology: parentPayload.technology,
      difficulty: parentPayload.difficulty,
      description: parentPayload.description,
      rawDocument: parentPayload.rawDocument,
      chapterCount: parentPayload.chapterCount,
      topicCount: parentPayload.topicCount,
      status: parentPayload.status as 'draft' | 'published',
      courseId,
      updatedBy: uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteSubjectDocFromFirestore(subjectId: string): Promise<void> {
  const safeId = toSafeFirestoreId(subjectId);
  const docPath = `subject_docs/${safeId}`;
  try {
    const topicsSnap = await getDocs(query(collection(db, `${docPath}/topics`), limit(250)));
    const DELETE_BATCH_SIZE = 15;
    for (let i = 0; i < topicsSnap.docs.length; i += DELETE_BATCH_SIZE) {
      const batch = writeBatch(db);
      topicsSnap.docs.slice(i, i + DELETE_BATCH_SIZE).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'subject_docs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function syncSubjectDocToAiTeacher(params: {
  subject: Pick<
    SubjectDocRecord,
    'subjectId' | 'slug' | 'title' | 'category' | 'technology' | 'difficulty' | 'description' | 'courseId' | 'status'
  >;
  topics: ParsedSubjectTopic[];
}): Promise<SubjectDocSyncResponse> {
  return apiRequest<SubjectDocSyncResponse>('/api/admin/subject-docs/sync', {
    method: 'POST',
    body: {
      subjectId: params.subject.subjectId,
      slug: params.subject.slug,
      title: params.subject.title,
      category: params.subject.category,
      technology: params.subject.technology,
      difficulty: params.subject.difficulty,
      description: params.subject.description,
      courseId: params.subject.courseId,
      status: params.subject.status,
      topics: params.topics,
    },
    timeoutMs: 60_000,
  });
}
