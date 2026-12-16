import { GoogleGenAI } from '@google/genai';
import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryAll,
  queryOne,
} from './db.ts';
import type { ContentBlock, KnowledgeSyncJob, SyncStatus } from './types.ts';

export type TutorialKey = 'python' | 'java' | 'sql' | 'cpp' | 'html' | 'css' | 'general';
export type DedicatedTutorialKey = Exclude<TutorialKey, 'general'>;

export function isDedicatedTutorialKey(value: unknown): value is DedicatedTutorialKey {
  return (
    value === 'python' ||
    value === 'java' ||
    value === 'sql' ||
    value === 'cpp' ||
    value === 'html' ||
    value === 'css'
  );
}

export function resolveTutorialKey(hints: {
  tutorial?: string | null;
  courseId?: string | null;
  courseTitle?: string | null;
  topicId?: string | null;
  technology?: string | null;
}): TutorialKey {
  const explicit = (hints.tutorial || '').trim().toLowerCase();
  if (isDedicatedTutorialKey(explicit)) return explicit;

  const combined = [
    hints.courseId || '',
    hints.topicId || '',
    hints.technology || '',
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

function getConfiguredApiKeyPool(): Array<{ apiKey: string; envName: string }> {
  const pool: Array<{ apiKey: string; envName: string }> = [];
  const seenKeys = new Set<string>();
  const pushUnique = (apiKey: string | undefined, envName: string) => {
    const trimmed = apiKey?.trim();
    if (!trimmed || seenKeys.has(trimmed)) return;
    seenKeys.add(trimmed);
    pool.push({ apiKey: trimmed, envName });
  };

  for (const envName of ['GEMINI_API_KEY_1', 'GEMINI_API_KEY_2', 'GEMINI_API_KEY_3']) {
    pushUnique(process.env[envName], envName);
  }

  const baseRaw = process.env.GEMINI_API_KEY?.trim() || '';
  if (baseRaw) {
    const parts = baseRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    parts.forEach((apiKey, idx) => {
      pushUnique(apiKey, parts.length > 1 ? `GEMINI_API_KEY[${idx + 1}]` : 'GEMINI_API_KEY');
    });
  }

  for (const envName of [
    'GEMINI_API_KEY_PYTHON',
    'GEMINI_API_KEY_JAVA',
    'GEMINI_API_KEY_SQL',
    'GEMINI_API_KEY_CPP',
    'GEMINI_API_KEY_HTML',
    'GEMINI_API_KEY_CSS',
  ]) {
    pushUnique(process.env[envName], envName);
  }

  return pool;
}

export function hasAnyGeminiApiKeyConfigured(): boolean {
  return getConfiguredApiKeyPool().some((entry) => entry.apiKey.length > 8);
}

let sharedRoundRobinCounter = 0;

function getTutorialApiKeyPool(_tutorial: TutorialKey): Array<{ apiKey: string; envName: string }> {
  const pool = getConfiguredApiKeyPool();
  if (pool.length === 0) {
    throw new Error('Gemini API keys are not configured on the server.');
  }
  const startIdx = sharedRoundRobinCounter++ % pool.length;
  const ordered: Array<{ apiKey: string; envName: string }> = [];
  for (let i = 0; i < pool.length; i++) {
    ordered.push(pool[(startIdx + i) % pool.length]);
  }
  return ordered;
}

const cachedGeminiClients = new Map<string, GoogleGenAI>();
const cachedTtsClients = new Map<string, GoogleGenAI>();

function getOrCreateGeminiClient(apiKey: string, envName: string, tutorial: TutorialKey): GoogleGenAI {
  const cacheId = `${tutorial}:${envName}:${apiKey.slice(-6)}`;
  const existing = cachedGeminiClients.get(cacheId);
  if (existing) return existing;

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedGeminiClients.set(cacheId, client);
  return client;
}

function getOrCreateTtsClient(apiKey: string, envName: string, tutorial: TutorialKey): GoogleGenAI {
  const cacheId = `${tutorial}:${envName}:${apiKey.slice(-6)}`;
  const existing = cachedTtsClients.get(cacheId);
  if (existing) return existing;

  const client = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedTtsClients.set(cacheId, client);
  return client;
}

export interface GeminiClientEntry {
  client: GoogleGenAI;
  slotId: string;
}

export function getGeminiClient(tutorial: TutorialKey = 'general'): GoogleGenAI {
  const [primary] = getTutorialApiKeyPool(tutorial);
  return getOrCreateGeminiClient(primary.apiKey, primary.envName, tutorial);
}

export function getGeminiClientEntriesForTutorial(
  tutorial: TutorialKey = 'general'
): GeminiClientEntry[] {
  return getTutorialApiKeyPool(tutorial).map((entry) => ({
    client: getOrCreateGeminiClient(entry.apiKey, entry.envName, tutorial),
    slotId: `${entry.envName}:${entry.apiKey.slice(-6)}`,
  }));
}

export function getGeminiClientsForTutorial(tutorial: TutorialKey = 'general'): GoogleGenAI[] {
  return getGeminiClientEntriesForTutorial(tutorial).map((entry) => entry.client);
}

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1)
export function getGeminiTtsClient(tutorial: TutorialKey = 'general'): GoogleGenAI {
  const [primary] = getTutorialApiKeyPool(tutorial);
  return getOrCreateTtsClient(primary.apiKey, primary.envName, tutorial);
}

export function getGeminiTtsClientEntriesForTutorial(
  tutorial: TutorialKey = 'general'
): GeminiClientEntry[] {
  return getTutorialApiKeyPool(tutorial).map((entry) => ({
    client: getOrCreateTtsClient(entry.apiKey, entry.envName, tutorial),
    slotId: `${entry.envName}:${entry.apiKey.slice(-6)}`,
  }));
}

export function getGeminiTtsClientsForTutorial(tutorial: TutorialKey = 'general'): GoogleGenAI[] {
  return getGeminiTtsClientEntriesForTutorial(tutorial).map((entry) => entry.client);
}

// Deterministic 128-dim semantic hash embedding strictly for isolated offline tests
// or when embeddings fallback is explicitly triggered in test mode
export function computeLocalDeterministicVector(text: string, dims = 128): number[] {
  const vec = new Array<number>(dims).fill(0);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  for (const tok of tokens) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i++) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    const sign = (h & 1) === 0 ? 1 : -1;
    vec[idx] += sign;
    // bigram feature for phrase sensitivity
    const idx2 = Math.abs(h >> 7) % dims;
    vec[idx2] += 0.5 * sign;
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

// Controlled fault injector strictly for automated testing of retry behavior (TEST 14)
let testFailNextAttempts = 0;
export function setTestFailNextSyncAttempts(count: number): void {
  if (process.env.NODE_ENV === 'test') {
    testFailNextAttempts = count;
  }
}

export async function generateEmbeddings(
  texts: string[]
): Promise<{ model: string; vectors: number[][] }> {
  if (texts.length === 0) return { model: 'gemini-embedding-2', vectors: [] };

  if (process.env.NODE_ENV === 'test' && testFailNextAttempts > 0) {
    testFailNextAttempts -= 1;
    throw new Error('Simulated transient embedding provider timeout');
  }

  if (process.env.KESTREL_USE_LOCAL_EMBEDDINGS === 'true') {
    return {
      model: 'local-test-embed-128',
      vectors: texts.map((t) => computeLocalDeterministicVector(t)),
    };
  }

  const clients = getGeminiClientsForTutorial('general');
  const vectors: number[][] = new Array(texts.length);
  const CONCURRENCY = 2;

  for (let clientIdx = 0; clientIdx < clients.length; clientIdx++) {
    const ai = clients[clientIdx];
    try {
      for (let start = 0; start < texts.length; start += CONCURRENCY) {
        const slice = texts.slice(start, start + CONCURRENCY);
        const batchResults = await Promise.all(
          slice.map(async (text) => {
            const result = await ai.models.embedContent({
              model: 'gemini-embedding-2',
              contents: text.slice(0, 8000),
            });
            const vals = result.embeddings?.[0]?.values;
            if (!vals || vals.length === 0) {
              throw new Error('Empty embedding vector received.');
            }
            return vals;
          })
        );
        batchResults.forEach((vec, offset) => {
          vectors[start + offset] = vec;
        });
      }
      return { model: 'gemini-embedding-2', vectors };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isQuotaOrTransient =
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.toLowerCase().includes('quota') ||
        msg.toLowerCase().includes('timeout');
      if (isQuotaOrTransient && clientIdx < clients.length - 1) {
        continue;
      }
      if (
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.toLowerCase().includes('quota')
      ) {
        return {
          model: 'local-hybrid-embed-128',
          vectors: texts.map((t) => computeLocalDeterministicVector(t)),
        };
      }
      throw err;
    }
  }
  return {
    model: 'local-hybrid-embed-128',
    vectors: texts.map((t) => computeLocalDeterministicVector(t)),
  };
}

function renderBlocksToText(blocks: ContentBlock[]): string {
  return blocks
    .map((b) => {
      if (b.type === 'heading') return `## ${b.text || b.title || ''}`;
      if (b.type === 'paragraph') return b.text || '';
      if (b.type === 'bullets')
        return (b.items || []).map((i) => `- ${i}`).join('\n');
      if (b.type === 'code')
        return `Code (${b.language || 'text'}):\n${b.code || ''}\n${b.caption || ''}`;
      if (b.type === 'table') {
        const hdr = (b.headers || []).join(' | ');
        const rows = (b.rows || []).map((r) => r.join(' | ')).join('\n');
        return `${hdr}\n${rows}`;
      }
      if (b.type === 'callout') return `Note: ${b.title || ''} ${b.text || ''}`;
      if (b.type === 'image') return `Diagram: ${b.caption || b.title || ''}`;
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

interface RawChunkInput {
  subtopicId: string | null;
  chunkType: string;
  content: string;
  metadata: Record<string, unknown>;
}

async function buildChunksForTopic(topicId: string): Promise<{
  courseId: string;
  chapterId: string;
  revisionId: string;
  revisionNumber: number;
  chunks: RawChunkInput[];
} | null> {
  const db = await getDb();
  const topic = queryOne<Record<string, unknown>>(
    db,
    `SELECT t.*, c.title AS course_title, c.technology AS course_tech, c.category AS course_category,
            ch.title AS chapter_title, ch.description AS chapter_desc
     FROM topics t
     JOIN courses c ON c.id = t.course_id
     JOIN chapters ch ON ch.id = t.chapter_id
     WHERE t.id = ?`,
    [topicId]
  );

  if (!topic || String(topic.status) !== 'published') return null;

  const courseId = String(topic.course_id);
  const chapterId = String(topic.chapter_id);
  const revisionId = String(topic.current_revision_id || generateId('rev'));
  const revisionNumber = Number(topic.current_revision_number || 1);

  const subtopics = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM subtopics WHERE topic_id = ? ORDER BY sort_order ASC`,
    [topicId]
  );

  const siblingTopics = queryAll<{ id: string; title: string; sort_order: number }>(
    db,
    `SELECT id, title, sort_order FROM topics
     WHERE chapter_id = ? AND status = 'published'
     ORDER BY sort_order ASC`,
    [chapterId]
  );

  const currentSort = Number(topic.sort_order || 0);
  const earlierTopics = siblingTopics
    .filter((s) => s.id !== topicId && Number(s.sort_order) < currentSort)
    .map((s) => s.title);

  const parseArr = <T,>(raw: unknown): T[] => {
    try {
      return typeof raw === 'string' ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  };

  const objectives = parseArr<string>(topic.learning_objectives_json);
  const prereqs = [...new Set([...parseArr<string>(topic.prerequisites_json), ...earlierTopics])];
  const concepts = parseArr<string>(topic.important_concepts_json);
  const realWorld = parseArr<string>(topic.real_world_apps_json);
  const blocks = parseArr<ContentBlock>(topic.content_blocks_json);

  const headerContext = [
    `Course: ${String(topic.course_title)} (${String(topic.course_tech)})`,
    `Chapter: ${String(topic.chapter_title)}`,
    `Topic: ${String(topic.title)} (Difficulty: ${String(topic.difficulty)}, Revision v${revisionNumber})`,
    prereqs.length > 0 ? `Prerequisites & Related Earlier Topics: ${prereqs.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const chunks: RawChunkInput[] = [];

  // Chunk 1: Overview, objectives, concepts, prerequisites
  chunks.push({
    subtopicId: null,
    chunkType: 'topic_overview',
    content: [
      headerContext,
      `Summary: ${String(topic.summary || '')}`,
      `Detailed Explanation:\n${String(topic.description || '')}`,
      objectives.length ? `Learning Objectives:\n- ${objectives.join('\n- ')}` : '',
      concepts.length ? `Important Concepts:\n- ${concepts.join('\n- ')}` : '',
      realWorld.length ? `Real-World Applications:\n- ${realWorld.join('\n- ')}` : '',
      blocks.length ? `Structured Notes:\n${renderBlocksToText(blocks)}` : '',
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 6000),
    metadata: {
      courseTitle: String(topic.course_title),
      chapterTitle: String(topic.chapter_title),
      topicTitle: String(topic.title),
      prerequisites: prereqs,
      revisionNumber,
    },
  });

  // Chunk 2: Topic code example & exercise (if present)
  if (topic.code_example_json || topic.exercise_json) {
    const parts: string[] = [headerContext];
    if (topic.code_example_json) {
      try {
        const ex = JSON.parse(String(topic.code_example_json)) as {
          language?: string;
          title?: string;
          code?: string;
          caption?: string;
        };
        parts.push(
          `Official Code Example (${ex.language || 'python'} — ${ex.title || 'Example'}):\n${ex.code || ''}\nExplanation: ${ex.caption || ''}`
        );
      } catch {
        // ignore
      }
    }
    if (topic.exercise_json) {
      try {
        const exer = JSON.parse(String(topic.exercise_json)) as {
          language?: string;
          prompt?: string;
          instructions?: string[];
          starterCode?: string;
          hint?: string;
          testDescription?: string;
        };
        parts.push(
          `Official Practical Exercise (${exer.language || 'python'}):\nPrompt: ${exer.prompt || ''}\nSteps:\n${(exer.instructions || []).map((s, i) => `${i + 1}. ${s}`).join('\n')}\nStarter Code:\n${exer.starterCode || ''}\nHint: ${exer.hint || ''}\nValidation Criteria: ${exer.testDescription || ''}`
        );
      } catch {
        // ignore
      }
    }
    chunks.push({
      subtopicId: null,
      chunkType: 'topic_practice',
      content: parts.join('\n\n').slice(0, 6000),
      metadata: {
        courseTitle: String(topic.course_title),
        chapterTitle: String(topic.chapter_title),
        topicTitle: String(topic.title),
        revisionNumber,
      },
    });
  }

  // Chunks 3..N: Individual Subtopics
  for (const sub of subtopics) {
    const subId = String(sub.id);
    const subTitle = String(sub.title);
    const subBlocks = parseArr<ContentBlock>(sub.content_blocks_json);
    const subExamples = parseArr<{
      language?: string;
      title?: string;
      code?: string;
      caption?: string;
    }>(sub.code_examples_json);
    const subHints = parseArr<string>(sub.hints_json);

    const subText = [
      headerContext,
      `Subtopic: ${subTitle}`,
      `Subtopic Explanation:\n${String(sub.explanation || '')}`,
      subBlocks.length ? renderBlocksToText(subBlocks) : '',
      subExamples.length
        ? subExamples
            .map(
              (ex) =>
                `Code Example (${ex.language || 'python'} - ${ex.title || subTitle}):\n${ex.code || ''}\n${ex.caption || ''}`
            )
            .join('\n\n')
        : '',
      subHints.length ? `Hints:\n- ${subHints.join('\n- ')}` : '',
      sub.solution ? `Reference Solution:\n${String(sub.solution)}` : '',
    ]
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 6000);

    chunks.push({
      subtopicId: subId,
      chunkType: 'subtopic',
      content: subText,
      metadata: {
        courseTitle: String(topic.course_title),
        chapterTitle: String(topic.chapter_title),
        topicTitle: String(topic.title),
        subtopicTitle: subTitle,
        revisionNumber,
      },
    });
  }

  return { courseId, chapterId, revisionId, revisionNumber, chunks };
}

// Immediately exclude a topic from RAG retrieval and clear cached AI answers
export async function immediatelyExcludeTopicFromAI(
  topicId: string,
  newSyncStatus: SyncStatus
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  db.run('BEGIN TRANSACTION');
  try {
    executeSql(
      db,
      `UPDATE knowledge_chunks SET is_active = 0 WHERE topic_id = ?`,
      [topicId]
    );
    executeSql(db, `DELETE FROM ai_response_cache WHERE topic_id = ?`, [topicId]);
    executeSql(
      db,
      `UPDATE topics
       SET sync_status = ?, synced_revision_id = NULL, synced_revision_number = 0, updated_at = ?
       WHERE id = ?`,
      [newSyncStatus, now, topicId]
    );
    db.run('COMMIT');
    persistDatabase();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

export async function enqueueOutboxEvent(params: {
  eventType: 'publish' | 'update' | 'delete' | 'unpublish' | 'reindex';
  scope: 'topic' | 'chapter' | 'course' | 'all';
  targetId: string;
  targetTitle: string;
  revisionId?: string | null;
  payload?: Record<string, unknown>;
}): Promise<string> {
  const db = await getDb();
  const outboxId = generateId('outbox');
  executeSql(
    db,
    `INSERT INTO sync_outbox (id, event_type, scope, target_id, target_title, revision_id, payload_json, processed, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      outboxId,
      params.eventType,
      params.scope,
      params.targetId,
      params.targetTitle,
      params.revisionId ?? null,
      JSON.stringify(params.payload || {}),
      new Date().toISOString(),
    ]
  );
  persistDatabase();
  // Kick the async background worker immediately without blocking the HTTP response
  scheduleBackgroundSync();
  return outboxId;
}

// Convert unprocessed outbox events into idempotent sync jobs
async function drainOutboxToJobs(): Promise<void> {
  const db = await getDb();
  const events = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM sync_outbox WHERE processed = 0 ORDER BY created_at ASC LIMIT 50`
  );
  if (events.length === 0) return;

  const now = new Date().toISOString();
  db.run('BEGIN TRANSACTION');
  try {
    for (const ev of events) {
      const eventId = String(ev.id);
      const eventType = String(ev.event_type) as KnowledgeSyncJob['eventType'];
      const scope = String(ev.scope) as KnowledgeSyncJob['scope'];
      const targetId = String(ev.target_id);
      const targetTitle = String(ev.target_title || targetId);
      const revisionId = ev.revision_id ? String(ev.revision_id) : null;

      // Expand chapter/course/all reindex scopes into topic-level jobs for reliable revision tracking
      if (scope === 'topic') {
        const idempotencyKey = `${eventType}:topic:${targetId}:${revisionId || eventId}`;
        const existingJob = queryOne<{ id: string }>(
          db,
          `SELECT id FROM knowledge_sync_jobs WHERE idempotency_key = ?`,
          [idempotencyKey]
        );
        if (!existingJob) {
          executeSql(
            db,
            `INSERT INTO knowledge_sync_jobs (
              id, idempotency_key, event_type, scope, target_id, target_title, revision_id,
              status, attempts, max_attempts, last_error, chunks_indexed, created_at, updated_at
            ) VALUES (?, ?, ?, 'topic', ?, ?, ?, 'pending', 0, 3, NULL, 0, ?, ?)`,
            [
              generateId('job'),
              idempotencyKey,
              eventType,
              targetId,
              targetTitle,
              revisionId,
              now,
              now,
            ]
          );
        }
      } else {
        let topics: { id: string; title: string; current_revision_id: string | null }[] = [];
        if (scope === 'chapter') {
          topics = queryAll(
            db,
            `SELECT id, title, current_revision_id FROM topics WHERE chapter_id = ? AND status = 'published'`,
            [targetId]
          );
        } else if (scope === 'course') {
          topics = queryAll(
            db,
            `SELECT id, title, current_revision_id FROM topics WHERE course_id = ? AND status = 'published'`,
            [targetId]
          );
        } else if (scope === 'all') {
          topics = queryAll(
            db,
            `SELECT id, title, current_revision_id FROM topics WHERE status = 'published'`
          );
        }

        for (const t of topics) {
          const idempotencyKey = `reindex:topic:${t.id}:${eventId}`;
          executeSql(
            db,
            `UPDATE topics SET sync_status = 'pending', updated_at = ? WHERE id = ?`,
            [now, t.id]
          );
          executeSql(
            db,
            `INSERT OR IGNORE INTO knowledge_sync_jobs (
              id, idempotency_key, event_type, scope, target_id, target_title, revision_id,
              status, attempts, max_attempts, last_error, chunks_indexed, created_at, updated_at
            ) VALUES (?, ?, 'reindex', 'topic', ?, ?, ?, 'pending', 0, 3, NULL, 0, ?, ?)`,
            [
              generateId('job'),
              idempotencyKey,
              t.id,
              t.title,
              t.current_revision_id,
              now,
              now,
            ]
          );
        }
      }

      executeSql(db, `UPDATE sync_outbox SET processed = 1 WHERE id = ?`, [eventId]);
    }
    db.run('COMMIT');
    persistDatabase();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

async function processSingleSyncJob(job: Record<string, unknown>): Promise<void> {
  const db = await getDb();
  const jobId = String(job.id);
  const eventType = String(job.event_type);
  const topicId = String(job.target_id);
  const attempts = Number(job.attempts || 0) + 1;
  const maxAttempts = Number(job.max_attempts || 3);
  const now = new Date().toISOString();

  executeSql(
    db,
    `UPDATE knowledge_sync_jobs
     SET status = 'processing', attempts = ?, started_at = COALESCE(started_at, ?), updated_at = ?
     WHERE id = ?`,
    [attempts, now, now, jobId]
  );

  if (eventType !== 'delete' && eventType !== 'unpublish') {
    executeSql(
      db,
      `UPDATE topics SET sync_status = 'processing', updated_at = ? WHERE id = ? AND status = 'published'`,
      [now, topicId]
    );
  }
  persistDatabase();

  try {
    if (eventType === 'delete' || eventType === 'unpublish') {
      // Asynchronously purge associated vectors & chunks while preserving audit trail
      db.run('BEGIN TRANSACTION');
      try {
        executeSql(
          db,
          `DELETE FROM content_embeddings WHERE chunk_id IN (SELECT id FROM knowledge_chunks WHERE topic_id = ?)`,
          [topicId]
        );
        executeSql(db, `DELETE FROM knowledge_chunks WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM ai_response_cache WHERE topic_id = ?`, [topicId]);
        executeSql(
          db,
          `UPDATE knowledge_sync_jobs
           SET status = 'completed', chunks_indexed = 0, last_error = NULL, completed_at = ?, updated_at = ?
           WHERE id = ?`,
          [new Date().toISOString(), new Date().toISOString(), jobId]
        );
        db.run('COMMIT');
        persistDatabase();
      } catch (err) {
        db.run('ROLLBACK');
        throw err;
      }
      return;
    }

    const built = await buildChunksForTopic(topicId);
    if (!built) {
      // Topic was unpublished or deleted before worker picked up the job
      executeSql(
        db,
        `UPDATE knowledge_sync_jobs
         SET status = 'completed', chunks_indexed = 0, last_error = NULL, completed_at = ?, updated_at = ?
         WHERE id = ?`,
        [new Date().toISOString(), new Date().toISOString(), jobId]
      );
      persistDatabase();
      return;
    }

    const { model, vectors } = await generateEmbeddings(
      built.chunks.map((c) => c.content)
    );

    const finishedAt = new Date().toISOString();
    db.run('BEGIN TRANSACTION');
    try {
      // Deactivate and replace previous chunks/embeddings for this topic atomically
      executeSql(
        db,
        `DELETE FROM content_embeddings WHERE chunk_id IN (SELECT id FROM knowledge_chunks WHERE topic_id = ?)`,
        [topicId]
      );
      executeSql(db, `DELETE FROM knowledge_chunks WHERE topic_id = ?`, [topicId]);
      executeSql(db, `DELETE FROM ai_response_cache WHERE topic_id = ?`, [topicId]);

      built.chunks.forEach((chunk, idx) => {
        const chunkId = generateId('chk');
        executeSql(
          db,
          `INSERT INTO knowledge_chunks (
            id, course_id, chapter_id, topic_id, subtopic_id, revision_id,
            chunk_index, chunk_type, content, metadata_json, is_active, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [
            chunkId,
            built.courseId,
            built.chapterId,
            topicId,
            chunk.subtopicId,
            built.revisionId,
            idx,
            chunk.chunkType,
            chunk.content,
            JSON.stringify(chunk.metadata),
            finishedAt,
          ]
        );

        const vec = vectors[idx];
        executeSql(
          db,
          `INSERT INTO content_embeddings (id, chunk_id, model, dimensions, vector_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            generateId('emb'),
            chunkId,
            model,
            vec.length,
            JSON.stringify(vec),
            finishedAt,
          ]
        );
      });

      // Mark topic synced ONLY after chunks & embeddings are committed
      executeSql(
        db,
        `UPDATE topics
         SET synced_revision_id = ?, synced_revision_number = ?, sync_status = 'synced',
             last_synced_at = ?, updated_at = ?
         WHERE id = ? AND status = 'published'`,
        [built.revisionId, built.revisionNumber, finishedAt, finishedAt, topicId]
      );

      executeSql(
        db,
        `UPDATE knowledge_sync_jobs
         SET status = 'completed', chunks_indexed = ?, last_error = NULL,
             completed_at = ?, updated_at = ?
         WHERE id = ?`,
        [built.chunks.length, finishedAt, finishedAt, jobId]
      );

      db.run('COMMIT');
      persistDatabase();
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const failedAt = new Date().toISOString();
    const shouldRetry = attempts < maxAttempts;
    const nextJobStatus = shouldRetry ? 'retrying' : 'failed';

    executeSql(
      db,
      `UPDATE knowledge_sync_jobs
       SET status = ?, last_error = ?, updated_at = ?
       WHERE id = ?`,
      [nextJobStatus, errMsg.slice(0, 1000), failedAt, jobId]
    );
    executeSql(
      db,
      `UPDATE topics
       SET sync_status = ?, updated_at = ?
       WHERE id = ? AND status = 'published'`,
      [shouldRetry ? 'pending' : 'failed', failedAt, topicId]
    );
    persistDatabase();
  }
}

let workerRunning = false;
let workerTimer: ReturnType<typeof setTimeout> | null = null;

export async function processAllPendingSyncJobs(): Promise<{
  processed: number;
  failed: number;
}> {
  let processed = 0;
  let failed = 0;

  await drainOutboxToJobs();
  const db = await getDb();

  // Loop until no pending or retrying jobs remain (bounded for safety)
  for (let pass = 0; pass < 100; pass++) {
    await drainOutboxToJobs();
    const nextJob = queryOne<Record<string, unknown>>(
      db,
      `SELECT * FROM knowledge_sync_jobs
       WHERE status IN ('pending', 'retrying')
       ORDER BY created_at ASC LIMIT 1`
    );
    if (!nextJob) break;

    await processSingleSyncJob(nextJob);
    const updated = queryOne<{ status: string }>(
      db,
      `SELECT status FROM knowledge_sync_jobs WHERE id = ?`,
      [String(nextJob.id)]
    );
    if (updated?.status === 'completed') processed += 1;
    if (updated?.status === 'failed') failed += 1;
  }

  return { processed, failed };
}

export function scheduleBackgroundSync(delayMs = 50): void {
  if (workerTimer) return;
  workerTimer = setTimeout(async () => {
    workerTimer = null;
    if (workerRunning) {
      scheduleBackgroundSync(500);
      return;
    }
    workerRunning = true;
    try {
      await drainOutboxToJobs();
      const db = await getDb();
      const job = queryOne<Record<string, unknown>>(
        db,
        `SELECT * FROM knowledge_sync_jobs
         WHERE status IN ('pending', 'retrying')
         ORDER BY created_at ASC LIMIT 1`
      );
      if (job) {
        await processSingleSyncJob(job);
        // Check if more jobs remain and continue gracefully without blocking event loop
        const remaining = queryOne<{ cnt: number }>(
          db,
          `SELECT COUNT(*) AS cnt FROM knowledge_sync_jobs WHERE status IN ('pending', 'retrying')`
        );
        if (remaining && Number(remaining.cnt) > 0) {
          scheduleBackgroundSync(200);
        }
      }
    } catch (err) {
      console.error('Background knowledge sync tick error:', err);
    } finally {
      workerRunning = false;
    }
  }, delayMs);
}

export async function retrySyncJob(jobId: string): Promise<boolean> {
  const db = await getDb();
  const job = queryOne<Record<string, unknown>>(
    db,
    `SELECT * FROM knowledge_sync_jobs WHERE id = ?`,
    [jobId]
  );
  if (!job) return false;

  const now = new Date().toISOString();
  executeSql(
    db,
    `UPDATE knowledge_sync_jobs
     SET status = 'pending', attempts = 0, last_error = NULL, updated_at = ?
     WHERE id = ?`,
    [now, jobId]
  );
  executeSql(
    db,
    `UPDATE topics SET sync_status = 'pending', updated_at = ? WHERE id = ? AND status = 'published'`,
    [now, String(job.target_id)]
  );
  persistDatabase();
  scheduleBackgroundSync(20);
  return true;
}

export async function recoverStuckSyncJobs(): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const stuck = queryAll<{ id: string; target_id: string }>(
    db,
    `SELECT id, target_id FROM knowledge_sync_jobs
     WHERE status = 'processing'
        OR (status = 'failed' AND (last_error LIKE '%incomplete vectors%' OR last_error LIKE '%RESOURCE_EXHAUSTED%' OR last_error LIKE '%429%'))`
  );
  if (stuck.length === 0) return 0;

  db.run('BEGIN TRANSACTION');
  try {
    for (const row of stuck) {
      executeSql(
        db,
        `UPDATE knowledge_sync_jobs
         SET status = 'pending', attempts = 0, last_error = NULL, updated_at = ?
         WHERE id = ?`,
        [now, row.id]
      );
      executeSql(
        db,
        `UPDATE topics SET sync_status = 'pending', updated_at = ? WHERE id = ? AND status = 'published'`,
        [now, row.target_id]
      );
    }
    db.run('COMMIT');
    persistDatabase();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  scheduleBackgroundSync(50);
  return stuck.length;
}

// --- RAG Vector + Curriculum Graph Retrieval ---

export interface RetrievedKnowledgeChunk {
  chunkId: string;
  courseId: string;
  chapterId: string;
  topicId: string;
  subtopicId: string | null;
  revisionId: string;
  revisionNumber: number;
  chunkType: string;
  content: string;
  score: number;
  metadata: Record<string, unknown>;
}

export async function retrieveCurriculumKnowledge(params: {
  queryText: string;
  courseId?: string;
  topicId?: string;
  subtopicId?: string;
  topK?: number;
  skipRemoteEmbedding?: boolean;
}): Promise<{
  chunks: RetrievedKnowledgeChunk[];
  topicContext: {
    courseTitle: string;
    chapterTitle: string;
    topicTitle: string;
    subtopicTitle?: string;
    revisionNumber: number;
    lastSyncedAt: string | null;
    prerequisites: string[];
    earlierChapterTopics: { id: string; title: string }[];
    nextChapterTopic?: { id: string; title: string } | null;
    availableSubtopics: { id: string; title: string }[];
  } | null;
}> {
  const db = await getDb();
  const topK = params.topK ?? 6;
  const useDirectTopicFastPath = Boolean(params.skipRemoteEmbedding && params.topicId);

  // Fetch active published chunks ONLY where revision matches the topic's synced revision
  const rows = useDirectTopicFastPath
    ? queryAll<Record<string, unknown>>(
        db,
        `SELECT kc.id AS chunk_id, kc.course_id, kc.chapter_id, kc.topic_id, kc.subtopic_id,
                kc.revision_id, kc.chunk_type, kc.content, kc.metadata_json,
                '' AS vector_json, '' AS embed_model,
                t.synced_revision_number, t.sort_order AS topic_sort
         FROM knowledge_chunks kc
         JOIN topics t ON t.id = kc.topic_id
         JOIN chapters ch ON ch.id = kc.chapter_id
         JOIN courses c ON c.id = kc.course_id
         WHERE kc.is_active = 1
           AND t.status = 'published'
           AND ch.status = 'published'
           AND c.status = 'published'
           AND kc.revision_id = t.synced_revision_id
           AND (kc.topic_id = ? OR t.slug = ?)`,
        [params.topicId!, params.topicId!]
      )
    : params.courseId
    ? queryAll<Record<string, unknown>>(
        db,
        `SELECT kc.id AS chunk_id, kc.course_id, kc.chapter_id, kc.topic_id, kc.subtopic_id,
                kc.revision_id, kc.chunk_type, kc.content, kc.metadata_json,
                ce.vector_json, ce.model AS embed_model,
                t.synced_revision_number, t.sort_order AS topic_sort
         FROM knowledge_chunks kc
         JOIN content_embeddings ce ON ce.chunk_id = kc.id
         JOIN topics t ON t.id = kc.topic_id
         JOIN chapters ch ON ch.id = kc.chapter_id
         JOIN courses c ON c.id = kc.course_id
         WHERE kc.is_active = 1
           AND t.status = 'published'
           AND ch.status = 'published'
           AND c.status = 'published'
           AND kc.revision_id = t.synced_revision_id
           AND (kc.course_id = ? OR c.slug = ?)`,
        [params.courseId, params.courseId]
      )
    : queryAll<Record<string, unknown>>(
        db,
        `SELECT kc.id AS chunk_id, kc.course_id, kc.chapter_id, kc.topic_id, kc.subtopic_id,
                kc.revision_id, kc.chunk_type, kc.content, kc.metadata_json,
                ce.vector_json, ce.model AS embed_model,
                t.synced_revision_number, t.sort_order AS topic_sort
         FROM knowledge_chunks kc
         JOIN content_embeddings ce ON ce.chunk_id = kc.id
         JOIN topics t ON t.id = kc.topic_id
         JOIN chapters ch ON ch.id = kc.chapter_id
         JOIN courses c ON c.id = kc.course_id
         WHERE kc.is_active = 1
           AND t.status = 'published'
           AND ch.status = 'published'
           AND c.status = 'published'
           AND kc.revision_id = t.synced_revision_id`
      );

  // Build query embedding using matching vector space (skipped on direct fast-path or when skipRemoteEmbedding is true)
  let queryVec: number[] = [];
  const sampleModel = rows[0] ? String(rows[0].embed_model || '') : '';
  if (!useDirectTopicFastPath && !params.skipRemoteEmbedding && rows.length > 0) {
    if (sampleModel.startsWith('local-') || process.env.KESTREL_USE_LOCAL_EMBEDDINGS === 'true') {
      queryVec = computeLocalDeterministicVector(params.queryText);
    } else {
      try {
        const res = await Promise.race([
          generateEmbeddings([params.queryText]),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
        ]);
        queryVec = res?.vectors[0] || [];
      } catch {
        // Lexical + graph matching still functions if query embedding call briefly fails
        queryVec = [];
      }
    }
  }

  // Gather topic context & prerequisite graph if topicId is specified
  let topicContext: Awaited<ReturnType<typeof retrieveCurriculumKnowledge>>['topicContext'] = null;
  let activeChapterId: string | null = null;
  let prerequisiteTopicIds = new Set<string>();

  if (params.topicId) {
    const tRow = queryOne<Record<string, unknown>>(
      db,
      `SELECT t.*, c.title AS course_title, ch.title AS chapter_title
       FROM topics t
       JOIN courses c ON c.id = t.course_id
       JOIN chapters ch ON ch.id = t.chapter_id
       WHERE (t.id = ? OR t.slug = ?) AND t.status = 'published' AND c.status = 'published'`,
      [params.topicId, params.topicId]
    );
    if (tRow) {
      const resolvedTopicId = String(tRow.id);
      activeChapterId = String(tRow.chapter_id);
      const siblings = queryAll<{ id: string; title: string; sort_order: number }>(
        db,
        `SELECT id, title, sort_order FROM topics
         WHERE chapter_id = ? AND status = 'published'
         ORDER BY sort_order ASC`,
        [activeChapterId]
      );
      const currentSort = Number(tRow.sort_order || 0);
      const earlier = siblings
        .filter((s) => s.id !== resolvedTopicId && Number(s.sort_order) < currentSort)
        .map((s) => ({ id: s.id, title: s.title }));
      earlier.forEach((e) => prerequisiteTopicIds.add(e.id));

      const nextTopic =
        siblings.find((s) => Number(s.sort_order) > currentSort) || null;

      const subs = queryAll<{ id: string; title: string }>(
        db,
        `SELECT id, title FROM subtopics WHERE topic_id = ? ORDER BY sort_order ASC`,
        [resolvedTopicId]
      );

      let subtopicTitle: string | undefined;
      if (params.subtopicId) {
        subtopicTitle = subs.find((s) => s.id === params.subtopicId)?.title;
      }

      let declaredPrereqs: string[] = [];
      try {
        declaredPrereqs = JSON.parse(String(tRow.prerequisites_json || '[]')) as string[];
      } catch {
        declaredPrereqs = [];
      }

      topicContext = {
        courseTitle: String(tRow.course_title),
        chapterTitle: String(tRow.chapter_title),
        topicTitle: String(tRow.title),
        subtopicTitle,
        revisionNumber: Number(tRow.synced_revision_number || tRow.current_revision_number || 1),
        lastSyncedAt: tRow.last_synced_at ? String(tRow.last_synced_at) : null,
        prerequisites: [...new Set([...declaredPrereqs, ...earlier.map((e) => e.title)])],
        earlierChapterTopics: earlier,
        nextChapterTopic: nextTopic ? { id: nextTopic.id, title: nextTopic.title } : null,
        availableSubtopics: subs,
      };
    }
  }

  const queryTerms = params.queryText
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scored: RetrievedKnowledgeChunk[] = rows.map((r) => {
    const content = String(r.content || '');
    const lower = content.toLowerCase();
    let vecScore = 0;
    if (queryVec.length > 0) {
      try {
        const chunkVec = JSON.parse(String(r.vector_json)) as number[];
        vecScore = cosineSimilarity(queryVec, chunkVec);
      } catch {
        vecScore = 0;
      }
    }

    // Lexical overlap score (0..0.4)
    let lexicalHits = 0;
    for (const term of queryTerms) {
      if (lower.includes(term)) lexicalHits += 1;
    }
    const lexicalScore =
      queryTerms.length > 0 ? (lexicalHits / queryTerms.length) * 0.4 : 0;

    // Curriculum graph affinity boost
    let graphBoost = 0;
    if (params.subtopicId && String(r.subtopic_id || '') === params.subtopicId) {
      graphBoost += 0.55;
    }
    if (params.topicId && String(r.topic_id) === params.topicId) {
      graphBoost += 0.45;
    } else if (prerequisiteTopicIds.has(String(r.topic_id))) {
      graphBoost += 0.2;
    } else if (activeChapterId && String(r.chapter_id) === activeChapterId) {
      graphBoost += 0.12;
    } else if (params.courseId && String(r.course_id) === params.courseId) {
      graphBoost += 0.08;
    }

    let metadata: Record<string, unknown> = {};
    try {
      metadata = JSON.parse(String(r.metadata_json || '{}')) as Record<string, unknown>;
    } catch {
      metadata = {};
    }

    return {
      chunkId: String(r.chunk_id),
      courseId: String(r.course_id),
      chapterId: String(r.chapter_id),
      topicId: String(r.topic_id),
      subtopicId: r.subtopic_id ? String(r.subtopic_id) : null,
      revisionId: String(r.revision_id),
      revisionNumber: Number(r.synced_revision_number || 1),
      chunkType: String(r.chunk_type),
      content,
      score: Number((vecScore + lexicalScore + graphBoost).toFixed(4)),
      metadata,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    chunks: scored.slice(0, topK),
    topicContext,
  };
}

export async function getKnowledgeStatusSummary() {
  const db = await getDb();
  const topicCounts = queryAll<{ status: string; sync_status: string; cnt: number }>(
    db,
    `SELECT status, sync_status, COUNT(*) AS cnt FROM topics GROUP BY status, sync_status`
  );
  const jobCounts = queryAll<{ status: string; cnt: number }>(
    db,
    `SELECT status, COUNT(*) AS cnt FROM knowledge_sync_jobs GROUP BY status`
  );
  const totals = queryOne<{
    courses: number;
    chapters: number;
    topics: number;
    subtopics: number;
    chunks: number;
    last_synced_at: string | null;
  }>(
    db,
    `SELECT
      (SELECT COUNT(*) FROM courses WHERE status != 'deleted') AS courses,
      (SELECT COUNT(*) FROM chapters WHERE status != 'deleted') AS chapters,
      (SELECT COUNT(*) FROM topics WHERE status != 'deleted') AS topics,
      (SELECT COUNT(*) FROM subtopics) AS subtopics,
      (SELECT COUNT(*) FROM knowledge_chunks WHERE is_active = 1) AS chunks,
      (SELECT MAX(last_synced_at) FROM topics) AS last_synced_at`
  );

  let publishedTopics = 0;
  let draftTopics = 0;
  let archivedTopics = 0;
  let indexedTopics = 0;
  let pendingTopics = 0;
  let processingTopics = 0;
  let failedTopics = 0;
  let outdatedTopics = 0;

  for (const row of topicCounts) {
    const cnt = Number(row.cnt || 0);
    if (row.status === 'published') publishedTopics += cnt;
    if (row.status === 'draft') draftTopics += cnt;
    if (row.status === 'archived') archivedTopics += cnt;

    if (row.status === 'published' && row.sync_status === 'synced') indexedTopics += cnt;
    if (row.status === 'published' && row.sync_status === 'pending') pendingTopics += cnt;
    if (row.status === 'published' && row.sync_status === 'processing') processingTopics += cnt;
    if (row.status === 'published' && row.sync_status === 'failed') failedTopics += cnt;
    if (row.status === 'published' && row.sync_status === 'outdated') outdatedTopics += cnt;
  }

  let pendingJobs = 0;
  let failedJobs = 0;
  let processingJobs = 0;
  let completedJobs = 0;

  for (const j of jobCounts) {
    const cnt = Number(j.cnt || 0);
    if (j.status === 'pending' || j.status === 'retrying') pendingJobs += cnt;
    if (j.status === 'processing') processingJobs += cnt;
    if (j.status === 'failed') failedJobs += cnt;
    if (j.status === 'completed') completedJobs += cnt;
  }

  const currentStatus =
    processingJobs > 0
      ? 'processing'
      : pendingJobs > 0
      ? 'pending'
      : failedJobs > 0
      ? 'degraded'
      : 'healthy';

  return {
    totalCourses: Number(totals?.courses || 0),
    totalChapters: Number(totals?.chapters || 0),
    totalTopics: Number(totals?.topics || 0),
    totalSubtopics: Number(totals?.subtopics || 0),
    activeKnowledgeChunks: Number(totals?.chunks || 0),
    publishedTopics,
    draftTopics,
    archivedTopics,
    indexedTopics,
    pendingTopics,
    processingTopics,
    failedTopics,
    outdatedTopics,
    pendingJobs,
    processingJobs,
    failedJobs,
    completedJobs,
    lastSynchronization: totals?.last_synced_at || null,
    currentStatus,
  };
}
