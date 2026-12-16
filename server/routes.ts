import { Router, type Response } from 'express';
import {
  attachOptionalAuth,
  requireAuthenticated,
  requireOwner,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  executeSql,
  generateId,
  getCurriculumTree,
  getDb,
  getRecentAiTelemetry,
  getRecentAuditLogs,
  getStudentMasteryList,
  getSyncJobs,
  persistDatabase,
  queryAll,
  queryOne,
  recordAuditLog,
  slugify,
} from './db.ts';
import {
  enqueueOutboxEvent,
  getKnowledgeStatusSummary,
  hasAnyGeminiApiKeyConfigured,
  immediatelyExcludeTopicFromAI,
  isDedicatedTutorialKey,
  resolveTutorialKey,
  retrieveCurriculumKnowledge,
  retrySyncJob,
  type TutorialKey,
} from './knowledge.ts';
import {
  AiTeachingError,
  runAiTeachingAgent,
  synthesizeTeacherSpeech,
} from './ai-agent.ts';
import { generateAdaptiveDailyPlan } from './assistant-agent.ts';
import { runPlatformChatbot } from './chatbot-agent.ts';
import { createClassroomRouter } from './classroom-routes.ts';
import { importPythonMasterclassCurriculum } from './python-curriculum.ts';
import { importJavaMasterclassCurriculum } from './java-curriculum.ts';
import { importSqlMasterclassCurriculum } from './sql-curriculum.ts';
import { importCppMasterclassCurriculum } from './cpp-curriculum.ts';
import { importHtmlMasterclassCurriculum } from './html-curriculum.ts';
import { importCssMasterclassCurriculum } from './css-curriculum.ts';
import { syncSubjectDocToCurriculum, type SubjectDocTopicSyncInput } from './subject-doc-sync.ts';
import { disposeNotebookKernel, executeNotebookCode } from './runtime.ts';
import type { ContentStatus, DifficultyLevel, TeachingMode } from './types.ts';

// Lightweight per-IP rate limiter for AI endpoints
const aiRateMap = new Map<string, { count: number; resetAt: number }>();
function checkAiRateLimit(ip: string): boolean {
  if (process.env.NODE_ENV === 'test') return false;
  const now = Date.now();
  const entry = aiRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    aiRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 40;
}

const VALID_STATUSES: ContentStatus[] = ['draft', 'published', 'archived', 'deleted'];
const VALID_DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function cleanString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function cleanStringArray(val: unknown, maxItems = 30, maxLen = 400): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .slice(0, maxItems)
    .map((v) => v.trim().slice(0, maxLen));
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Helper: create a new curriculum revision for a topic & enqueue outbox event if published
async function createRevisionAndSyncTopic(params: {
  topicId: string;
  actorEmail: string;
  eventType: 'publish' | 'update';
}): Promise<{ revisionId: string; revisionNumber: number }> {
  const db = await getDb();
  const topic = queryOne<Record<string, unknown>>(
    db,
    `SELECT * FROM topics WHERE id = ?`,
    [params.topicId]
  );
  if (!topic) throw new Error('Topic not found');

  const subtopics = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM subtopics WHERE topic_id = ? ORDER BY sort_order ASC`,
    [params.topicId]
  );

  const nextRevNumber = Number(topic.current_revision_number || 0) + 1;
  const revId = generateId('rev');
  const now = new Date().toISOString();

  const snapshot = {
    topicId: params.topicId,
    title: topic.title,
    summary: topic.summary,
    description: topic.description,
    difficulty: topic.difficulty,
    learningObjectives: topic.learning_objectives_json,
    prerequisites: topic.prerequisites_json,
    importantConcepts: topic.important_concepts_json,
    realWorldApplications: topic.real_world_apps_json,
    contentBlocks: topic.content_blocks_json,
    codeExample: topic.code_example_json,
    exercise: topic.exercise_json,
    subtopics: subtopics.map((s) => ({
      id: s.id,
      title: s.title,
      explanation: s.explanation,
      codeExamples: s.code_examples_json,
      hints: s.hints_json,
      solution: s.solution,
    })),
  };

  db.run('BEGIN TRANSACTION');
  try {
    // Supersede older revisions
    executeSql(
      db,
      `UPDATE curriculum_revisions SET status = 'superseded' WHERE topic_id = ? AND status = 'active'`,
      [params.topicId]
    );
    executeSql(
      db,
      `INSERT INTO curriculum_revisions (id, topic_id, revision_number, snapshot_json, status, created_by, created_at)
       VALUES (?, ?, ?, ?, 'active', ?, ?)`,
      [revId, params.topicId, nextRevNumber, JSON.stringify(snapshot), params.actorEmail, now]
    );
    executeSql(
      db,
      `INSERT INTO learning_content (id, topic_id, subtopic_id, revision_id, content_blocks_json, markdown_body, created_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?)`,
      [
        generateId('lc'),
        params.topicId,
        revId,
        String(topic.content_blocks_json || '[]'),
        String(topic.description || ''),
        now,
      ]
    );

    const isPublished = String(topic.status) === 'published';
    const nextSyncStatus = isPublished ? 'pending' : String(topic.status);
    executeSql(
      db,
      `UPDATE topics
       SET current_revision_id = ?, current_revision_number = ?, sync_status = ?, updated_at = ?
       WHERE id = ?`,
      [revId, nextRevNumber, nextSyncStatus, now, params.topicId]
    );
    // Invalidate stale response caches immediately on edit
    executeSql(db, `DELETE FROM ai_response_cache WHERE topic_id = ?`, [params.topicId]);
    db.run('COMMIT');
    persistDatabase();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  if (String(topic.status) === 'published') {
    await enqueueOutboxEvent({
      eventType: params.eventType,
      scope: 'topic',
      targetId: params.topicId,
      targetTitle: String(topic.title),
      revisionId: revId,
    });
  }

  return { revisionId: revId, revisionNumber: nextRevNumber };
}

export function createApiRouter(): Router {
  const router = Router();

  // =========================================================================
  // 1. PUBLIC / STUDENT PUBLISHED CURRICULUM ENDPOINTS
  // =========================================================================

  router.get('/curriculum/published', async (_req, res: Response) => {
    try {
      const courses = await getCurriculumTree({ publishedOnly: true });
      res.json({ courses });
    } catch (err) {
      console.error('GET /api/curriculum/published error:', err);
      res.status(500).json({ error: 'Unable to load published curriculum.' });
    }
  });

  router.get('/curriculum/courses/:slug', async (req, res: Response) => {
    try {
      const courses = await getCurriculumTree({ publishedOnly: true });
      const course = courses.find(
        (c) => c.slug === req.params.slug || c.id === req.params.slug
      );
      if (!course) {
        res.status(404).json({ error: 'Published course not found.' });
        return;
      }
      res.json({ course });
    } catch (err) {
      console.error('GET /api/curriculum/courses/:slug error:', err);
      res.status(500).json({ error: 'Unable to load course.' });
    }
  });

  // =========================================================================
  // 2. OWNER-ONLY CURRICULUM STUDIO ADMIN ENDPOINTS (Real 401/403 Auth)
  // =========================================================================

  router.get(
    '/admin/curriculum',
    requireOwner,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const [courses, summary, auditLogs] = await Promise.all([
          getCurriculumTree({ publishedOnly: false }),
          getKnowledgeStatusSummary(),
          getRecentAuditLogs(40),
        ]);
        res.json({ courses, summary, auditLogs });
      } catch (err) {
        console.error('GET /api/admin/curriculum error:', err);
        res.status(500).json({ error: 'Unable to load Curriculum Studio.' });
      }
    }
  );

  // --- Courses CRUD ---
  router.post(
    '/admin/courses',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const title = cleanString(body.title, 160);
        if (title.length < 2) {
          res.status(400).json({ error: 'Course title must be at least 2 characters.' });
          return;
        }
        const db = await getDb();
        const id = generateId('course');
        const baseSlug = slugify(body.slug ? String(body.slug) : title);
        const existingSlug = queryOne<{ id: string }>(
          db,
          `SELECT id FROM courses WHERE slug = ?`,
          [baseSlug]
        );
        const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
        const maxOrder = queryOne<{ m: number }>(
          db,
          `SELECT COALESCE(MAX(sort_order), -1) AS m FROM courses`
        );
        const sortOrder =
          typeof body.sortOrder === 'number' ? body.sortOrder : Number(maxOrder?.m ?? -1) + 1;

        const status: ContentStatus = VALID_STATUSES.includes(body.status)
          ? body.status
          : 'draft';
        const difficulty: DifficultyLevel = VALID_DIFFICULTIES.includes(body.difficulty)
          ? body.difficulty
          : 'Beginner';
        const now = new Date().toISOString();

        const shortDescription = cleanString(
          body.shortDescription || body.description,
          240,
          'Hands-on interactive course.'
        );
        const description = cleanString(body.description, 4000, shortDescription);
        const image = isSafeHttpUrl(String(body.image || '')) ? String(body.image) : '';

        executeSql(
          db,
          `INSERT INTO courses (
            id, slug, title, short_description, description, category, technology,
            difficulty, duration_hours, instructor_name, instructor_role, instructor_bio,
            enrollment_count, rating, is_featured, is_new, image, accent_color, status,
            sort_order, learning_outcomes_json, prerequisites_json, skills_json, faq_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 5.0, 0, 1, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`,
          [
            id,
            slug,
            title,
            shortDescription,
            description,
            cleanString(body.category, 80, 'Python'),
            cleanString(body.technology, 80, 'Python'),
            difficulty,
            Math.max(0.5, Math.min(200, Number(body.durationHours) || 3)),
            cleanString(body.instructorName, 100, 'tech.com Faculty'),
            cleanString(body.instructorRole, 100, 'Curriculum Owner'),
            cleanString(body.instructorBio, 500, ''),
            image,
            cleanString(body.accentColor, 20, '#059669'),
            status,
            sortOrder,
            JSON.stringify(cleanStringArray(body.learningOutcomes)),
            JSON.stringify(cleanStringArray(body.prerequisites)),
            JSON.stringify(cleanStringArray(body.skills)),
            now,
            now,
          ]
        );
        persistDatabase();

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'course.create',
          entityType: 'course',
          entityId: id,
          details: { title, slug, status },
        });

        res.status(201).json({ id, slug, title, status, sortOrder });
      } catch (err) {
        console.error('POST /api/admin/courses error:', err);
        res.status(500).json({ error: 'Unable to create course.' });
      }
    }
  );

  router.put(
    '/admin/courses/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM courses WHERE id = ? OR slug = ?`,
          [req.params.id, req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Course not found.' });
          return;
        }
        const courseId = String(existing.id);
        const body = req.body ?? {};
        const prevStatus = String(existing.status);
        const nextStatus: ContentStatus = VALID_STATUSES.includes(body.status)
          ? body.status
          : (prevStatus as ContentStatus);
        const difficulty: DifficultyLevel = VALID_DIFFICULTIES.includes(body.difficulty)
          ? body.difficulty
          : (String(existing.difficulty) as DifficultyLevel);
        const now = new Date().toISOString();

        executeSql(
          db,
          `UPDATE courses SET
            title = ?, short_description = ?, description = ?, category = ?, technology = ?,
            difficulty = ?, duration_hours = ?, instructor_name = ?, status = ?, sort_order = ?,
            learning_outcomes_json = ?, prerequisites_json = ?, skills_json = ?, updated_at = ?
           WHERE id = ?`,
          [
            cleanString(body.title, 160, String(existing.title)),
            cleanString(body.shortDescription, 240, String(existing.short_description)),
            cleanString(body.description, 4000, String(existing.description)),
            cleanString(body.category, 80, String(existing.category)),
            cleanString(body.technology, 80, String(existing.technology)),
            difficulty,
            body.durationHours !== undefined
              ? Math.max(0.5, Math.min(200, Number(body.durationHours) || 3))
              : Number(existing.duration_hours),
            cleanString(body.instructorName, 100, String(existing.instructor_name)),
            nextStatus,
            typeof body.sortOrder === 'number'
              ? body.sortOrder
              : Number(existing.sort_order),
            body.learningOutcomes
              ? JSON.stringify(cleanStringArray(body.learningOutcomes))
              : String(existing.learning_outcomes_json),
            body.prerequisites
              ? JSON.stringify(cleanStringArray(body.prerequisites))
              : String(existing.prerequisites_json),
            body.skills
              ? JSON.stringify(cleanStringArray(body.skills))
              : String(existing.skills_json),
            now,
            courseId,
          ]
        );
        persistDatabase();

        // If course was unpublished or archived, immediately exclude its topics from RAG
        if (prevStatus === 'published' && nextStatus !== 'published') {
          const courseTopics = queryAll<{ id: string; title: string }>(
            db,
            `SELECT id, title FROM topics WHERE course_id = ?`,
            [courseId]
          );
          for (const t of courseTopics) {
            await immediatelyExcludeTopicFromAI(
              t.id,
              nextStatus === 'archived' ? 'archived' : 'draft'
            );
            await enqueueOutboxEvent({
              eventType: 'unpublish',
              scope: 'topic',
              targetId: t.id,
              targetTitle: t.title,
            });
          }
        } else if (prevStatus !== 'published' && nextStatus === 'published') {
          await enqueueOutboxEvent({
            eventType: 'reindex',
            scope: 'course',
            targetId: courseId,
            targetTitle: cleanString(body.title, 160, String(existing.title)),
          });
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'course.update',
          entityType: 'course',
          entityId: courseId,
          details: { status: nextStatus, prevStatus },
        });

        res.json({ id: courseId, status: nextStatus, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/admin/courses/:id error:', err);
        res.status(500).json({ error: 'Unable to update course.' });
      }
    }
  );

  router.delete(
    '/admin/courses/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<{ id: string; title: string }>(
          db,
          `SELECT id, title FROM courses WHERE id = ? OR slug = ?`,
          [req.params.id, req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Course not found.' });
          return;
        }
        const courseTopics = queryAll<{ id: string; title: string }>(
          db,
          `SELECT id, title FROM topics WHERE course_id = ?`,
          [existing.id]
        );
        for (const t of courseTopics) {
          await immediatelyExcludeTopicFromAI(t.id, 'deleted');
          await enqueueOutboxEvent({
            eventType: 'delete',
            scope: 'topic',
            targetId: t.id,
            targetTitle: t.title,
          });
        }

        const now = new Date().toISOString();
        executeSql(
          db,
          `UPDATE courses SET status = 'deleted', updated_at = ? WHERE id = ?`,
          [now, existing.id]
        );
        executeSql(
          db,
          `UPDATE chapters SET status = 'deleted', updated_at = ? WHERE course_id = ?`,
          [now, existing.id]
        );
        executeSql(
          db,
          `UPDATE topics SET status = 'deleted', sync_status = 'deleted', updated_at = ? WHERE course_id = ?`,
          [now, existing.id]
        );
        persistDatabase();

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'course.delete',
          entityType: 'course',
          entityId: existing.id,
          details: { title: existing.title },
        });

        res.json({ deleted: true, id: existing.id });
      } catch (err) {
        console.error('DELETE /api/admin/courses/:id error:', err);
        res.status(500).json({ error: 'Unable to delete course.' });
      }
    }
  );

  // --- Chapters CRUD ---
  router.post(
    '/admin/chapters',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const courseId = cleanString(body.courseId, 128);
        const title = cleanString(body.title, 180);
        if (!courseId || title.length < 2) {
          res.status(400).json({ error: 'Valid courseId and chapter title are required.' });
          return;
        }
        const db = await getDb();
        const course = queryOne<{ id: string }>(
          db,
          `SELECT id FROM courses WHERE id = ? OR slug = ?`,
          [courseId, courseId]
        );
        if (!course) {
          res.status(404).json({ error: 'Parent course not found.' });
          return;
        }
        const maxOrder = queryOne<{ m: number }>(
          db,
          `SELECT COALESCE(MAX(sort_order), -1) AS m FROM chapters WHERE course_id = ?`,
          [course.id]
        );
        const sortOrder =
          typeof body.sortOrder === 'number' ? body.sortOrder : Number(maxOrder?.m ?? -1) + 1;
        const id = generateId('ch');
        const now = new Date().toISOString();

        executeSql(
          db,
          `INSERT INTO chapters (id, course_id, title, description, sort_order, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'published', ?, ?)`,
          [id, course.id, title, cleanString(body.description, 1000), sortOrder, now, now]
        );
        persistDatabase();

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'chapter.create',
          entityType: 'chapter',
          entityId: id,
          details: { courseId: course.id, title },
        });

        res.status(201).json({ id, courseId: course.id, title, sortOrder });
      } catch (err) {
        console.error('POST /api/admin/chapters error:', err);
        res.status(500).json({ error: 'Unable to create chapter.' });
      }
    }
  );

  router.put(
    '/admin/chapters/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM chapters WHERE id = ?`,
          [req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Chapter not found.' });
          return;
        }
        const body = req.body ?? {};
        const now = new Date().toISOString();
        const nextStatus: ContentStatus = VALID_STATUSES.includes(body.status)
          ? body.status
          : (String(existing.status) as ContentStatus);

        executeSql(
          db,
          `UPDATE chapters SET title = ?, description = ?, sort_order = ?, status = ?, updated_at = ? WHERE id = ?`,
          [
            cleanString(body.title, 180, String(existing.title)),
            cleanString(body.description, 1000, String(existing.description)),
            typeof body.sortOrder === 'number'
              ? body.sortOrder
              : Number(existing.sort_order),
            nextStatus,
            now,
            String(existing.id),
          ]
        );
        persistDatabase();

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'chapter.update',
          entityType: 'chapter',
          entityId: String(existing.id),
          details: { title: body.title, status: nextStatus },
        });

        res.json({ id: String(existing.id), status: nextStatus, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/admin/chapters/:id error:', err);
        res.status(500).json({ error: 'Unable to update chapter.' });
      }
    }
  );

  router.delete(
    '/admin/chapters/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<{ id: string; title: string }>(
          db,
          `SELECT id, title FROM chapters WHERE id = ?`,
          [req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Chapter not found.' });
          return;
        }
        const chapterTopics = queryAll<{ id: string; title: string }>(
          db,
          `SELECT id, title FROM topics WHERE chapter_id = ?`,
          [existing.id]
        );
        for (const t of chapterTopics) {
          await immediatelyExcludeTopicFromAI(t.id, 'deleted');
          await enqueueOutboxEvent({
            eventType: 'delete',
            scope: 'topic',
            targetId: t.id,
            targetTitle: t.title,
          });
        }
        const now = new Date().toISOString();
        executeSql(
          db,
          `UPDATE chapters SET status = 'deleted', updated_at = ? WHERE id = ?`,
          [now, existing.id]
        );
        executeSql(
          db,
          `UPDATE topics SET status = 'deleted', sync_status = 'deleted', updated_at = ? WHERE chapter_id = ?`,
          [now, existing.id]
        );
        persistDatabase();

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'chapter.delete',
          entityType: 'chapter',
          entityId: existing.id,
          details: { title: existing.title },
        });

        res.json({ deleted: true, id: existing.id });
      } catch (err) {
        console.error('DELETE /api/admin/chapters/:id error:', err);
        res.status(500).json({ error: 'Unable to delete chapter.' });
      }
    }
  );

  // --- Topics CRUD (with automatic revisions & RAG synchronization) ---
  router.post(
    '/admin/topics',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const courseId = cleanString(body.courseId, 128);
        const chapterId = cleanString(body.chapterId, 128);
        const title = cleanString(body.title, 180);
        if (!courseId || !chapterId || title.length < 2) {
          res
            .status(400)
            .json({ error: 'courseId, chapterId, and a valid topic title are required.' });
          return;
        }
        const db = await getDb();
        const chapter = queryOne<{ id: string; course_id: string }>(
          db,
          `SELECT id, course_id FROM chapters WHERE id = ?`,
          [chapterId]
        );
        if (!chapter) {
          res.status(404).json({ error: 'Parent chapter not found.' });
          return;
        }
        const maxOrder = queryOne<{ m: number }>(
          db,
          `SELECT COALESCE(MAX(sort_order), -1) AS m FROM topics WHERE chapter_id = ?`,
          [chapter.id]
        );
        const sortOrder =
          typeof body.sortOrder === 'number' ? body.sortOrder : Number(maxOrder?.m ?? -1) + 1;
        const id = generateId('topic');
        const slug = `${slugify(title)}-${id.slice(-4)}`;
        const status: ContentStatus = VALID_STATUSES.includes(body.status)
          ? body.status
          : 'draft';
        const difficulty: DifficultyLevel = VALID_DIFFICULTIES.includes(body.difficulty)
          ? body.difficulty
          : 'Beginner';
        const now = new Date().toISOString();

        executeSql(
          db,
          `INSERT INTO topics (
            id, course_id, chapter_id, slug, title, summary, description, difficulty,
            duration_minutes, xp_reward, sort_order, status, learning_objectives_json,
            prerequisites_json, important_concepts_json, real_world_apps_json,
            content_blocks_json, code_example_json, exercise_json, quiz_json,
            current_revision_id, current_revision_number, synced_revision_id,
            synced_revision_number, sync_status, last_synced_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, NULL, 0, ?, NULL, ?, ?)`,
          [
            id,
            chapter.course_id,
            chapter.id,
            slug,
            title,
            cleanString(body.summary, 400, title),
            cleanString(body.description, 12000),
            difficulty,
            Math.max(5, Math.min(240, Number(body.durationMinutes) || 15)),
            Math.max(10, Math.min(2000, Number(body.xpReward) || 100)),
            sortOrder,
            status,
            JSON.stringify(cleanStringArray(body.learningObjectives)),
            JSON.stringify(cleanStringArray(body.prerequisites)),
            JSON.stringify(cleanStringArray(body.importantConcepts)),
            JSON.stringify(cleanStringArray(body.realWorldApplications)),
            JSON.stringify(Array.isArray(body.contentBlocks) ? body.contentBlocks.slice(0, 50) : []),
            body.codeExample ? JSON.stringify(body.codeExample) : null,
            body.exercise ? JSON.stringify(body.exercise) : null,
            body.quiz ? JSON.stringify(body.quiz) : null,
            status === 'published' ? 'pending' : status,
            now,
            now,
          ]
        );
        persistDatabase();

        const rev = await createRevisionAndSyncTopic({
          topicId: id,
          actorEmail: req.authUser!.email,
          eventType: 'publish',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'topic.create',
          entityType: 'topic',
          entityId: id,
          details: { title, status, revisionNumber: rev.revisionNumber },
        });

        res.status(201).json({
          id,
          slug,
          title,
          status,
          revisionId: rev.revisionId,
          revisionNumber: rev.revisionNumber,
          syncStatus: status === 'published' ? 'pending' : status,
        });
      } catch (err) {
        console.error('POST /api/admin/topics error:', err);
        res.status(500).json({ error: 'Unable to create topic.' });
      }
    }
  );

  router.put(
    '/admin/topics/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM topics WHERE id = ? OR slug = ?`,
          [req.params.id, req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Topic not found.' });
          return;
        }
        const topicId = String(existing.id);
        const prevStatus = String(existing.status) as ContentStatus;
        const body = req.body ?? {};
        const nextStatus: ContentStatus = VALID_STATUSES.includes(body.status)
          ? body.status
          : prevStatus;
        const difficulty: DifficultyLevel = VALID_DIFFICULTIES.includes(body.difficulty)
          ? body.difficulty
          : (String(existing.difficulty) as DifficultyLevel);
        const now = new Date().toISOString();

        executeSql(
          db,
          `UPDATE topics SET
            title = ?, summary = ?, description = ?, difficulty = ?,
            duration_minutes = ?, xp_reward = ?, sort_order = ?, status = ?,
            learning_objectives_json = ?, prerequisites_json = ?,
            important_concepts_json = ?, real_world_apps_json = ?,
            content_blocks_json = ?, code_example_json = ?, exercise_json = ?,
            quiz_json = ?, updated_at = ?
           WHERE id = ?`,
          [
            cleanString(body.title, 180, String(existing.title)),
            cleanString(body.summary, 400, String(existing.summary)),
            body.description !== undefined
              ? cleanString(body.description, 12000)
              : String(existing.description),
            difficulty,
            body.durationMinutes !== undefined
              ? Math.max(5, Math.min(240, Number(body.durationMinutes) || 15))
              : Number(existing.duration_minutes),
            body.xpReward !== undefined
              ? Math.max(10, Math.min(2000, Number(body.xpReward) || 100))
              : Number(existing.xp_reward),
            typeof body.sortOrder === 'number'
              ? body.sortOrder
              : Number(existing.sort_order),
            nextStatus,
            body.learningObjectives !== undefined
              ? JSON.stringify(cleanStringArray(body.learningObjectives))
              : String(existing.learning_objectives_json),
            body.prerequisites !== undefined
              ? JSON.stringify(cleanStringArray(body.prerequisites))
              : String(existing.prerequisites_json),
            body.importantConcepts !== undefined
              ? JSON.stringify(cleanStringArray(body.importantConcepts))
              : String(existing.important_concepts_json),
            body.realWorldApplications !== undefined
              ? JSON.stringify(cleanStringArray(body.realWorldApplications))
              : String(existing.real_world_apps_json),
            body.contentBlocks !== undefined
              ? JSON.stringify(Array.isArray(body.contentBlocks) ? body.contentBlocks.slice(0, 50) : [])
              : String(existing.content_blocks_json),
            body.codeExample !== undefined
              ? body.codeExample
                ? JSON.stringify(body.codeExample)
                : null
              : (existing.code_example_json as string | null),
            body.exercise !== undefined
              ? body.exercise
                ? JSON.stringify(body.exercise)
                : null
              : (existing.exercise_json as string | null),
            body.quiz !== undefined
              ? body.quiz
                ? JSON.stringify(body.quiz)
                : null
              : (existing.quiz_json as string | null),
            now,
            topicId,
          ]
        );
        persistDatabase();

        let revisionNumber = Number(existing.current_revision_number || 0);
        let syncStatus = String(existing.sync_status);

        if (nextStatus === 'published') {
          const rev = await createRevisionAndSyncTopic({
            topicId,
            actorEmail: req.authUser!.email,
            eventType: prevStatus === 'published' ? 'update' : 'publish',
          });
          revisionNumber = rev.revisionNumber;
          syncStatus = 'pending';
        } else if (prevStatus === 'published') {
          // Immediately exclude from AI retrieval + purge cache + queue async vector deletion
          const mappedSync = nextStatus === 'archived' ? 'archived' : 'draft';
          await immediatelyExcludeTopicFromAI(topicId, mappedSync);
          await enqueueOutboxEvent({
            eventType: 'unpublish',
            scope: 'topic',
            targetId: topicId,
            targetTitle: cleanString(body.title, 180, String(existing.title)),
          });
          syncStatus = mappedSync;
        } else {
          // Draft edit — bump revision without publishing to AI
          const rev = await createRevisionAndSyncTopic({
            topicId,
            actorEmail: req.authUser!.email,
            eventType: 'update',
          });
          revisionNumber = rev.revisionNumber;
          syncStatus = nextStatus;
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'topic.update',
          entityType: 'topic',
          entityId: topicId,
          details: { prevStatus, nextStatus, revisionNumber },
        });

        res.json({ id: topicId, status: nextStatus, revisionNumber, syncStatus, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/admin/topics/:id error:', err);
        res.status(500).json({ error: 'Unable to update topic.' });
      }
    }
  );

  router.delete(
    '/admin/topics/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<{ id: string; title: string }>(
          db,
          `SELECT id, title FROM topics WHERE id = ? OR slug = ?`,
          [req.params.id, req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Topic not found.' });
          return;
        }

        // 1. Immediately exclude from AI retrieval & clear caches
        await immediatelyExcludeTopicFromAI(existing.id, 'deleted');
        // 2. Mark topic & revisions deleted (preserve audit record)
        const now = new Date().toISOString();
        executeSql(
          db,
          `UPDATE topics SET status = 'deleted', sync_status = 'deleted', updated_at = ? WHERE id = ?`,
          [now, existing.id]
        );
        executeSql(
          db,
          `UPDATE curriculum_revisions SET status = 'deleted' WHERE topic_id = ?`,
          [existing.id]
        );
        persistDatabase();

        // 3. Queue asynchronous vector deletion
        await enqueueOutboxEvent({
          eventType: 'delete',
          scope: 'topic',
          targetId: existing.id,
          targetTitle: existing.title,
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'topic.delete',
          entityType: 'topic',
          entityId: existing.id,
          details: { title: existing.title },
        });

        res.json({ deleted: true, id: existing.id });
      } catch (err) {
        console.error('DELETE /api/admin/topics/:id error:', err);
        res.status(500).json({ error: 'Unable to delete topic.' });
      }
    }
  );

  // --- Subtopics CRUD ---
  router.post(
    '/admin/subtopics',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const topicId = cleanString(body.topicId, 128);
        const title = cleanString(body.title, 180);
        if (!topicId || title.length < 2) {
          res.status(400).json({ error: 'topicId and a valid subtopic title are required.' });
          return;
        }
        const db = await getDb();
        const topic = queryOne<{ id: string; status: string }>(
          db,
          `SELECT id, status FROM topics WHERE id = ? OR slug = ?`,
          [topicId, topicId]
        );
        if (!topic) {
          res.status(404).json({ error: 'Parent topic not found.' });
          return;
        }
        const maxOrder = queryOne<{ m: number }>(
          db,
          `SELECT COALESCE(MAX(sort_order), -1) AS m FROM subtopics WHERE topic_id = ?`,
          [topic.id]
        );
        const sortOrder =
          typeof body.sortOrder === 'number' ? body.sortOrder : Number(maxOrder?.m ?? -1) + 1;
        const id = generateId('sub');
        const now = new Date().toISOString();

        const refs = Array.isArray(body.references)
          ? body.references
              .filter(
                (r: unknown): r is { label: string; url: string } =>
                  typeof r === 'object' &&
                  r !== null &&
                  typeof (r as { label?: unknown }).label === 'string' &&
                  typeof (r as { url?: unknown }).url === 'string' &&
                  isSafeHttpUrl((r as { url: string }).url)
              )
              .slice(0, 10)
          : [];

        executeSql(
          db,
          `INSERT INTO subtopics (
            id, topic_id, title, explanation, sort_order, content_blocks_json,
            code_examples_json, exercise_json, hints_json, solution, references_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            topic.id,
            title,
            cleanString(body.explanation, 10000),
            sortOrder,
            JSON.stringify(Array.isArray(body.contentBlocks) ? body.contentBlocks.slice(0, 40) : []),
            JSON.stringify(Array.isArray(body.codeExamples) ? body.codeExamples.slice(0, 10) : []),
            body.exercise ? JSON.stringify(body.exercise) : null,
            JSON.stringify(cleanStringArray(body.hints, 10, 500)),
            cleanString(body.solution, 8000),
            JSON.stringify(refs),
            now,
            now,
          ]
        );
        persistDatabase();

        // Bump parent topic revision and re-sync AI knowledge if published
        if (topic.status === 'published') {
          await createRevisionAndSyncTopic({
            topicId: topic.id,
            actorEmail: req.authUser!.email,
            eventType: 'update',
          });
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'subtopic.create',
          entityType: 'subtopic',
          entityId: id,
          details: { topicId: topic.id, title },
        });

        res.status(201).json({ id, topicId: topic.id, title, sortOrder });
      } catch (err) {
        console.error('POST /api/admin/subtopics error:', err);
        res.status(500).json({ error: 'Unable to create subtopic.' });
      }
    }
  );

  router.put(
    '/admin/subtopics/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM subtopics WHERE id = ?`,
          [req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Subtopic not found.' });
          return;
        }
        const body = req.body ?? {};
        const now = new Date().toISOString();

        const refs =
          body.references !== undefined && Array.isArray(body.references)
            ? body.references
                .filter(
                  (r: unknown): r is { label: string; url: string } =>
                    typeof r === 'object' &&
                    r !== null &&
                    typeof (r as { label?: unknown }).label === 'string' &&
                    typeof (r as { url?: unknown }).url === 'string' &&
                    isSafeHttpUrl((r as { url: string }).url)
                )
                .slice(0, 10)
            : null;

        executeSql(
          db,
          `UPDATE subtopics SET
            title = ?, explanation = ?, sort_order = ?, content_blocks_json = ?,
            code_examples_json = ?, exercise_json = ?, hints_json = ?, solution = ?,
            references_json = ?, updated_at = ?
           WHERE id = ?`,
          [
            cleanString(body.title, 180, String(existing.title)),
            body.explanation !== undefined
              ? cleanString(body.explanation, 10000)
              : String(existing.explanation),
            typeof body.sortOrder === 'number'
              ? body.sortOrder
              : Number(existing.sort_order),
            body.contentBlocks !== undefined
              ? JSON.stringify(Array.isArray(body.contentBlocks) ? body.contentBlocks.slice(0, 40) : [])
              : String(existing.content_blocks_json),
            body.codeExamples !== undefined
              ? JSON.stringify(Array.isArray(body.codeExamples) ? body.codeExamples.slice(0, 10) : [])
              : String(existing.code_examples_json),
            body.exercise !== undefined
              ? body.exercise
                ? JSON.stringify(body.exercise)
                : null
              : (existing.exercise_json as string | null),
            body.hints !== undefined
              ? JSON.stringify(cleanStringArray(body.hints, 10, 500))
              : String(existing.hints_json),
            body.solution !== undefined
              ? cleanString(body.solution, 8000)
              : String(existing.solution),
            refs !== null ? JSON.stringify(refs) : String(existing.references_json),
            now,
            String(existing.id),
          ]
        );
        persistDatabase();

        const topicId = String(existing.topic_id);
        const parent = queryOne<{ status: string }>(
          db,
          `SELECT status FROM topics WHERE id = ?`,
          [topicId]
        );
        if (parent?.status === 'published') {
          await createRevisionAndSyncTopic({
            topicId,
            actorEmail: req.authUser!.email,
            eventType: 'update',
          });
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'subtopic.update',
          entityType: 'subtopic',
          entityId: String(existing.id),
          details: { topicId },
        });

        res.json({ id: String(existing.id), topicId, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/admin/subtopics/:id error:', err);
        res.status(500).json({ error: 'Unable to update subtopic.' });
      }
    }
  );

  router.delete(
    '/admin/subtopics/:id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const existing = queryOne<{ id: string; topic_id: string; title: string }>(
          db,
          `SELECT id, topic_id, title FROM subtopics WHERE id = ?`,
          [req.params.id]
        );
        if (!existing) {
          res.status(404).json({ error: 'Subtopic not found.' });
          return;
        }
        executeSql(db, `DELETE FROM subtopics WHERE id = ?`, [existing.id]);
        persistDatabase();

        const parent = queryOne<{ status: string }>(
          db,
          `SELECT status FROM topics WHERE id = ?`,
          [existing.topic_id]
        );
        if (parent?.status === 'published') {
          await createRevisionAndSyncTopic({
            topicId: existing.topic_id,
            actorEmail: req.authUser!.email,
            eventType: 'update',
          });
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'subtopic.delete',
          entityType: 'subtopic',
          entityId: existing.id,
          details: { topicId: existing.topic_id, title: existing.title },
        });

        res.json({ deleted: true, id: existing.id });
      } catch (err) {
        console.error('DELETE /api/admin/subtopics/:id error:', err);
        res.status(500).json({ error: 'Unable to delete subtopic.' });
      }
    }
  );

  // =========================================================================
  // 3. OWNER-ONLY AI KNOWLEDGE SYNCHRONIZATION CENTER
  // =========================================================================

  router.get(
    '/admin/knowledge/status',
    requireOwner,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const summary = await getKnowledgeStatusSummary();
        const topics = queryAll<Record<string, unknown>>(
          db,
          `SELECT t.id, t.title, t.status, t.sync_status, t.current_revision_number,
                  t.synced_revision_number, t.last_synced_at,
                  c.id AS course_id, c.title AS course_title,
                  ch.id AS chapter_id, ch.title AS chapter_title,
                  (SELECT COUNT(*) FROM knowledge_chunks kc WHERE kc.topic_id = t.id AND kc.is_active = 1) AS active_chunks
           FROM topics t
           JOIN courses c ON c.id = t.course_id
           JOIN chapters ch ON ch.id = t.chapter_id
           WHERE t.status != 'deleted'
           ORDER BY c.sort_order ASC, ch.sort_order ASC, t.sort_order ASC`
        );
        res.json({
          summary,
          topics: topics.map((t) => ({
            id: String(t.id),
            title: String(t.title),
            status: String(t.status),
            syncStatus: String(t.sync_status),
            currentRevisionNumber: Number(t.current_revision_number || 0),
            syncedRevisionNumber: Number(t.synced_revision_number || 0),
            lastSyncedAt: t.last_synced_at ? String(t.last_synced_at) : null,
            courseId: String(t.course_id),
            courseTitle: String(t.course_title),
            chapterId: String(t.chapter_id),
            chapterTitle: String(t.chapter_title),
            activeChunks: Number(t.active_chunks || 0),
          })),
        });
      } catch (err) {
        console.error('GET /api/admin/knowledge/status error:', err);
        res.status(500).json({ error: 'Unable to load AI Knowledge Center status.' });
      }
    }
  );

  router.get(
    '/admin/knowledge/jobs',
    requireOwner,
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const jobs = await getSyncJobs(80);
        res.json({ jobs });
      } catch (err) {
        console.error('GET /api/admin/knowledge/jobs error:', err);
        res.status(500).json({ error: 'Unable to load synchronization jobs.' });
      }
    }
  );

  router.post(
    '/admin/knowledge/reindex',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const scope =
          body.scope === 'topic' ||
          body.scope === 'chapter' ||
          body.scope === 'course' ||
          body.scope === 'all'
            ? body.scope
            : 'all';
        const targetId = cleanString(body.targetId, 128, 'all');
        const db = await getDb();

        if (scope === 'topic') {
          const topic = queryOne<{
            id: string;
            title: string;
            status: string;
            current_revision_id: string | null;
          }>(db, `SELECT id, title, status, current_revision_id FROM topics WHERE id = ?`, [
            targetId,
          ]);
          if (!topic || topic.status !== 'published') {
            res.status(400).json({ error: 'Only published topics can be indexed.' });
            return;
          }
          executeSql(
            db,
            `UPDATE topics SET sync_status = 'pending', updated_at = ? WHERE id = ?`,
            [new Date().toISOString(), topic.id]
          );
          persistDatabase();
          await enqueueOutboxEvent({
            eventType: 'reindex',
            scope: 'topic',
            targetId: topic.id,
            targetTitle: topic.title,
            revisionId: topic.current_revision_id,
          });
        } else {
          await enqueueOutboxEvent({
            eventType: 'reindex',
            scope,
            targetId,
            targetTitle: `${scope}:${targetId}`,
          });
        }

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'knowledge.reindex',
          entityType: scope,
          entityId: targetId,
        });

        res.json({ queued: true, scope, targetId });
      } catch (err) {
        console.error('POST /api/admin/knowledge/reindex error:', err);
        res.status(500).json({ error: 'Unable to queue reindexing job.' });
      }
    }
  );

  router.post(
    '/admin/knowledge/retry/:job_id',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const ok = await retrySyncJob(req.params.job_id);
        if (!ok) {
          res.status(404).json({ error: 'Sync job not found.' });
          return;
        }
        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'knowledge.retry',
          entityType: 'sync_job',
          entityId: req.params.job_id,
        });
        res.json({ retried: true, jobId: req.params.job_id });
      } catch (err) {
        console.error('POST /api/admin/knowledge/retry error:', err);
        res.status(500).json({ error: 'Unable to retry synchronization job.' });
      }
    }
  );

  // =========================================================================
  // 4. DEDICATED PER-TUTORIAL & AI TEACHING AGENT ENDPOINTS
  // Dedicated Tutorial AI routes:
  //    Separate tutorial APIs: /api/tutorials/{python|java|sql|cpp|html|css}/{teach,tts,explain-code,generate-exercise,evaluate-answer}
  // =========================================================================

  const parseDedicatedTutorialParam = (
    req: AuthenticatedRequest,
    res: Response
  ): TutorialKey | null => {
    const raw = cleanString(req.params.tutorial, 32).toLowerCase();
    if (!isDedicatedTutorialKey(raw)) {
      res.status(400).json({
        error: `Unsupported tutorial API "${raw}". Use python, java, sql, cpp, html, or css.`,
        errorCategory: 'invalid_request',
        retryable: false,
      });
      return null;
    }
    return raw;
  };

  const handleAiTeach = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const rateKey = `${req.ip || 'unknown'}:${forcedTutorial || 'shared'}`;
      if (checkAiRateLimit(rateKey)) {
        res.status(429).json({
          error: 'Too many requests. Please wait a moment before asking again.',
          errorCategory: 'rate_limited',
          retryable: true,
        });
        return;
      }
      const body = req.body ?? {};
      const result = await runAiTeachingAgent({
        tutorial: forcedTutorial,
        userId: req.authUser?.uid,
        sessionId: cleanString(body.sessionId, 128) || undefined,
        courseId: cleanString(body.courseId, 128) || undefined,
        courseTitle: cleanString(body.courseTitle, 200) || undefined,
        chapterId: cleanString(body.chapterId, 128) || undefined,
        topicId: cleanString(body.topicId, 128) || undefined,
        topicTitle: cleanString(body.topicTitle, 200) || undefined,
        topicSummary: cleanString(body.topicSummary, 600) || undefined,
        topicDescription: cleanString(body.topicDescription, 3500) || undefined,
        subtopicId: cleanString(body.subtopicId, 128) || undefined,
        mode: (body.mode as TeachingMode) || 'teach_me',
        languageStyle: body.languageStyle,
        level: body.level,
        userMessage: cleanString(body.message || body.userMessage, 4000) || undefined,
        studentCode: cleanString(body.studentCode, 8000) || undefined,
        consoleError: cleanString(body.consoleError, 2000) || undefined,
        history: Array.isArray(body.history) ? body.history : undefined,
        stageIndex: typeof body.stageIndex === 'number' ? body.stageIndex : undefined,
        bypassCache: Boolean(body.bypassCache),
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiTeachingError) {
        res.status(err.httpStatus).json({
          error: err.message,
          errorCategory: err.category,
          requestId: err.requestId,
          retryable: err.retryable,
        });
        return;
      }
      console.error(`POST /api/${forcedTutorial ? `tutorials/${forcedTutorial}` : 'ai'}/teach error:`, err);
      res.status(500).json({
        error: 'Unable to reach AI Teaching Agent right now. Please try again.',
        errorCategory: 'backend_unavailable',
        retryable: true,
      });
    }
  };

  const handleAiTts = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const body = req.body ?? {};
      const text = cleanString(body.text, 1500);
      const voiceName = cleanString(body.voiceName, 32) || 'Kore';
      if (!text) {
        res.status(400).json({ error: 'Text is required for voice narration.' });
        return;
      }
      const tutorialKey =
        forcedTutorial ||
        resolveTutorialKey({
          tutorial: cleanString(body.tutorial, 32),
          courseId: cleanString(body.courseId, 128),
          topicId: cleanString(body.topicId, 128),
        });
      const { wavBuffer, mimeType } = await synthesizeTeacherSpeech({
        text,
        voiceName,
        tutorial: tutorialKey,
      });
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.status(200).send(wavBuffer);
    } catch (err) {
      if (err instanceof AiTeachingError) {
        if (err.httpStatus === 429 || err.httpStatus === 502 || err.httpStatus === 503) {
          const retryAfterSec = err.retryAfterSec || (err.httpStatus === 429 ? 600 : 120);
          res.status(200).json({
            fallback: 'browser',
            reason: err.category,
            retryAfterSec,
          });
          return;
        }
        res.status(err.httpStatus).json({
          error: err.message,
          errorCategory: err.category,
          retryable: err.retryable,
          retryAfterSec: err.retryAfterSec,
        });
        return;
      }
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.toLowerCase().includes('quota')) {
        res.status(200).json({
          fallback: 'browser',
          reason: 'rate_limited',
          retryAfterSec: 600,
        });
        return;
      }
      res.status(200).json({
        fallback: 'browser',
        reason: 'provider_unavailable',
        retryAfterSec: 120,
      });
    }
  };

  const handleAiExplainCode = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const rateKey = `${req.ip || 'unknown'}:${forcedTutorial || 'shared'}`;
      if (checkAiRateLimit(rateKey)) {
        res.status(429).json({
          error: 'Too many requests. Please wait a moment.',
          errorCategory: 'rate_limited',
          retryable: true,
        });
        return;
      }
      const body = req.body ?? {};
      const code = cleanString(body.code || body.studentCode, 8000);
      if (!code) {
        res.status(400).json({
          error: 'Please provide code to explain.',
          errorCategory: 'invalid_request',
          retryable: false,
        });
        return;
      }
      const result = await runAiTeachingAgent({
        tutorial: forcedTutorial,
        userId: req.authUser?.uid,
        sessionId: cleanString(body.sessionId, 128) || undefined,
        courseId: cleanString(body.courseId, 128) || undefined,
        courseTitle: cleanString(body.courseTitle, 200) || undefined,
        chapterId: cleanString(body.chapterId, 128) || undefined,
        topicId: cleanString(body.topicId, 128) || undefined,
        topicTitle: cleanString(body.topicTitle, 200) || undefined,
        topicSummary: cleanString(body.topicSummary, 600) || undefined,
        topicDescription: cleanString(body.topicDescription, 3500) || undefined,
        subtopicId: cleanString(body.subtopicId, 128) || undefined,
        mode: 'explain_code',
        languageStyle: body.languageStyle,
        level: body.level,
        userMessage:
          cleanString(body.question, 1000) ||
          'Explain this code line by line, including inputs, outputs, execution flow, and purpose.',
        studentCode: code,
        consoleError: cleanString(body.consoleError, 2000) || undefined,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiTeachingError) {
        res.status(err.httpStatus).json({
          error: err.message,
          errorCategory: err.category,
          requestId: err.requestId,
          retryable: err.retryable,
        });
        return;
      }
      console.error('POST explain-code error:', err);
      res.status(500).json({
        error: 'Unable to explain code right now.',
        errorCategory: 'backend_unavailable',
        retryable: true,
      });
    }
  };

  const handleAiGenerateExercise = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const rateKey = `${req.ip || 'unknown'}:${forcedTutorial || 'shared'}`;
      if (checkAiRateLimit(rateKey)) {
        res.status(429).json({
          error: 'Too many requests. Please wait a moment.',
          errorCategory: 'rate_limited',
          retryable: true,
        });
        return;
      }
      const body = req.body ?? {};
      const result = await runAiTeachingAgent({
        tutorial: forcedTutorial,
        userId: req.authUser?.uid,
        sessionId: cleanString(body.sessionId, 128) || undefined,
        courseId: cleanString(body.courseId, 128) || undefined,
        chapterId: cleanString(body.chapterId, 128) || undefined,
        topicId: cleanString(body.topicId, 128) || undefined,
        subtopicId: cleanString(body.subtopicId, 128) || undefined,
        mode: body.mode === 'code_with_me' ? 'code_with_me' : 'test_knowledge',
        languageStyle: body.languageStyle,
        level: body.level,
        userMessage:
          cleanString(body.focus, 1000) ||
          'Generate a fresh practical coding exercise and knowledge check questions for this topic.',
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiTeachingError) {
        res.status(err.httpStatus).json({
          error: err.message,
          errorCategory: err.category,
          requestId: err.requestId,
          retryable: err.retryable,
        });
        return;
      }
      console.error('POST generate-exercise error:', err);
      res.status(500).json({
        error: 'Unable to generate exercise right now.',
        errorCategory: 'backend_unavailable',
        retryable: true,
      });
    }
  };

  const handleAiEvaluateAnswer = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const rateKey = `${req.ip || 'unknown'}:${forcedTutorial || 'shared'}`;
      if (checkAiRateLimit(rateKey)) {
        res.status(429).json({
          error: 'Too many requests. Please wait a moment.',
          errorCategory: 'rate_limited',
          retryable: true,
        });
        return;
      }
      const body = req.body ?? {};
      const studentAnswer = cleanString(
        body.answer || body.studentCode || body.message || body.userMessage,
        8000
      );
      if (!studentAnswer) {
        res.status(400).json({
          error: 'Please provide your code or answer to evaluate.',
          errorCategory: 'invalid_request',
          retryable: false,
        });
        return;
      }
      const result = await runAiTeachingAgent({
        tutorial: forcedTutorial,
        userId: req.authUser?.uid,
        sessionId: cleanString(body.sessionId, 128) || undefined,
        courseId: cleanString(body.courseId, 128) || undefined,
        courseTitle: cleanString(body.courseTitle, 200) || undefined,
        chapterId: cleanString(body.chapterId, 128) || undefined,
        topicId: cleanString(body.topicId, 128) || undefined,
        topicTitle: cleanString(body.topicTitle, 200) || undefined,
        topicSummary: cleanString(body.topicSummary, 600) || undefined,
        topicDescription: cleanString(body.topicDescription, 3500) || undefined,
        subtopicId: cleanString(body.subtopicId, 128) || undefined,
        mode: 'code_with_me',
        languageStyle: body.languageStyle,
        level: body.level,
        userMessage: `Evaluate my submitted answer below. Tell me clearly whether it is correct, explain any misunderstanding gently, and give the next step. Context: ${cleanString(body.prompt, 800)}`,
        studentCode: studentAnswer,
        consoleError: cleanString(body.consoleError, 2000) || undefined,
        history: Array.isArray(body.history) ? body.history : undefined,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiTeachingError) {
        res.status(err.httpStatus).json({
          error: err.message,
          errorCategory: err.category,
          requestId: err.requestId,
          retryable: err.retryable,
        });
        return;
      }
      console.error('POST evaluate-answer error:', err);
      res.status(500).json({
        error: 'Unable to evaluate answer right now.',
        errorCategory: 'backend_unavailable',
        retryable: true,
      });
    }
  };

  // Dedicated per-tutorial endpoints (Python, Java, SQL)
  router.post(
    '/tutorials/:tutorial/teach',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const tutorial = parseDedicatedTutorialParam(req, res);
      if (!tutorial) return;
      await handleAiTeach(req, res, tutorial);
    }
  );
  router.post(
    '/tutorials/:tutorial/tts',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const tutorial = parseDedicatedTutorialParam(req, res);
      if (!tutorial) return;
      await handleAiTts(req, res, tutorial);
    }
  );
  router.post(
    '/tutorials/:tutorial/explain-code',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const tutorial = parseDedicatedTutorialParam(req, res);
      if (!tutorial) return;
      await handleAiExplainCode(req, res, tutorial);
    }
  );
  router.post(
    '/tutorials/:tutorial/generate-exercise',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const tutorial = parseDedicatedTutorialParam(req, res);
      if (!tutorial) return;
      await handleAiGenerateExercise(req, res, tutorial);
    }
  );
  router.post(
    '/tutorials/:tutorial/evaluate-answer',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const tutorial = parseDedicatedTutorialParam(req, res);
      if (!tutorial) return;
      await handleAiEvaluateAnswer(req, res, tutorial);
    }
  );

  // Backwards-compatible shared /api/ai/* endpoints (auto-resolve tutorial from courseId/topicId)
  router.post('/ai/teach', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) =>
    handleAiTeach(req, res)
  );
  router.post('/ai/tts', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) =>
    handleAiTts(req, res)
  );
  router.post('/ai/explain-code', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) =>
    handleAiExplainCode(req, res)
  );
  router.post(
    '/ai/generate-exercise',
    attachOptionalAuth,
    (req: AuthenticatedRequest, res: Response) => handleAiGenerateExercise(req, res)
  );
  router.post(
    '/ai/evaluate-answer',
    attachOptionalAuth,
    (req: AuthenticatedRequest, res: Response) => handleAiEvaluateAnswer(req, res)
  );

  // Preserved & upgraded /api/ai/chat endpoint
  router.post(
    '/ai/chat',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (checkAiRateLimit(req.ip || 'unknown')) {
          res.status(429).json({
            error: 'Too many requests. Please wait a moment before asking again.',
            errorCategory: 'rate_limited',
            retryable: true,
          });
          return;
        }
        const body = req.body ?? {};
        const messages = Array.isArray(body.messages) ? body.messages : [];
        if (messages.length === 0) {
          res.status(400).json({ error: 'Please provide at least one message.', errorCategory: 'invalid_request', retryable: false });
          return;
        }
        const lastMsg = messages[messages.length - 1];
        const history = messages.slice(0, -1);
        const result = await runAiTeachingAgent({
          userId: req.authUser?.uid,
          sessionId: cleanString(body.sessionId, 128) || undefined,
          courseId: cleanString(body.courseId, 128) || undefined,
          chapterId: cleanString(body.chapterId, 128) || undefined,
          topicId: cleanString(body.topicId, 128) || undefined,
          subtopicId: cleanString(body.subtopicId, 128) || undefined,
          mode: (body.mode as TeachingMode) || 'ask_anything',
          languageStyle: body.languageStyle,
          level: body.level,
          userMessage: cleanString(lastMsg?.content, 4000),
          studentCode: cleanString(body.studentCode, 8000) || undefined,
          consoleError: cleanString(body.consoleError, 2000) || undefined,
          history,
        });
        res.json(result);
      } catch (err) {
        if (err instanceof AiTeachingError) {
          res.status(err.httpStatus).json({
            error: err.message,
            errorCategory: err.category,
            requestId: err.requestId,
            retryable: err.retryable,
          });
          return;
        }
        console.error('POST /api/ai/chat error:', err);
        res.status(500).json({
          error: 'Unable to reach AI Tutor right now. Please try again.',
          errorCategory: 'backend_unavailable',
          retryable: true,
        });
      }
    }
  );

  // =========================================================================
  // 4A. PERSONAL ASSISTANT — ADAPTIVE DAILY TASKS GENERATOR
  // =========================================================================
  router.post(
    '/assistant/daily-tasks',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body ?? {};
        const plan = await generateAdaptiveDailyPlan({
          displayName: cleanString(body.displayName, 80) || req.authUser?.email?.split('@')[0],
          xp: typeof body.xp === 'number' ? body.xp : 0,
          todayXp: typeof body.todayXp === 'number' ? body.todayXp : 0,
          dailyXpGoal: typeof body.dailyXpGoal === 'number' ? body.dailyXpGoal : 250,
          streakDays: typeof body.streakDays === 'number' ? body.streakDays : 1,
          weeklyMinutes: typeof body.weeklyMinutes === 'number' ? body.weeklyMinutes : 0,
          weeklyGoalMinutes:
            typeof body.weeklyGoalMinutes === 'number' ? body.weeklyGoalMinutes : 120,
          learningGoal: cleanString(body.learningGoal, 240) || undefined,
          customFocus: cleanString(body.customFocus, 240) || undefined,
          todayDate: cleanString(body.todayDate, 20) || undefined,
          enrolledCourses: Array.isArray(body.enrolledCourses) ? body.enrolledCourses : [],
          weakTopics: Array.isArray(body.weakTopics) ? body.weakTopics : [],
          completedTaskIds: Array.isArray(body.completedTaskIds) ? body.completedTaskIds : [],
        });
        res.json(plan);
      } catch (err) {
        console.error('POST /api/assistant/daily-tasks error:', err);
        res.status(500).json({ error: 'Unable to generate daily tasks right now.' });
      }
    }
  );

  // =========================================================================
  // 4A-2. CLAUDE-FIRST PLATFORM CHATBOT
  // =========================================================================
  router.post(
    '/chatbot/message',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const clientIp = req.ip || 'unknown';
      if (checkAiRateLimit(clientIp)) {
        res.status(429).json({
          error: 'Too many chat messages in one minute. Please wait a few seconds.',
        });
        return;
      }
      try {
        const body = req.body ?? {};
        const message = cleanString(body.message, 3000);
        if (!message) {
          res.status(400).json({ error: 'Message is required.' });
          return;
        }
        const rawHistory = Array.isArray(body.history) ? body.history : [];
        const history = rawHistory
          .filter(
            (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
              Boolean(m) &&
              typeof m === 'object' &&
              ((m as { role?: unknown }).role === 'user' ||
                (m as { role?: unknown }).role === 'assistant') &&
              typeof (m as { content?: unknown }).content === 'string'
          )
          .slice(-10)
          .map((m: { role: 'user' | 'assistant'; content: string }) => ({
            role: m.role,
            content: cleanString(m.content, 2000),
          }));

        const ctx = body.context && typeof body.context === 'object' ? body.context : {};
        const result = await runPlatformChatbot({
          message,
          history,
          context: {
            currentPath: cleanString(ctx.currentPath, 160) || undefined,
            displayName:
              cleanString(ctx.displayName, 80) || req.authUser?.email?.split('@')[0],
            learningGoal: cleanString(ctx.learningGoal, 240) || undefined,
            xp: typeof ctx.xp === 'number' ? ctx.xp : undefined,
            streakDays: typeof ctx.streakDays === 'number' ? ctx.streakDays : undefined,
            enrolledCourses: Array.isArray(ctx.enrolledCourses)
              ? ctx.enrolledCourses
              : undefined,
          },
        });
        res.json(result);
      } catch (err) {
        console.error('POST /api/chatbot/message error:', err);
        res.status(503).json({
          error:
            err instanceof Error
              ? err.message
              : 'Unable to reach chatbot right now. Please try again.',
        });
      }
    }
  );

  // =========================================================================
  // 4B. OWNER-ONLY AI TEACHING DIAGNOSTICS & OBSERVABILITY
  // =========================================================================
  router.get(
    '/admin/ai-diagnostics',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const providerConfigured = hasAnyGeminiApiKeyConfigured();
        const summary = await getKnowledgeStatusSummary();
        const telemetry = await getRecentAiTelemetry(30);

        // Verify database persistence with lightweight read check
        const dbCheck = queryOne<{ ok: number }>(db, `SELECT 1 AS ok`);
        const databaseOk = Number(dbCheck?.ok) === 1;

        // Verify knowledge retrieval works on a published topic
        const sampleTopic = queryOne<{ id: string; course_id: string; title: string }>(
          db,
          `SELECT id, course_id, title FROM topics WHERE status = 'published' ORDER BY sort_order ASC LIMIT 1`
        );
        let retrievalOk = false;
        let retrievalChunkCount = 0;
        if (sampleTopic) {
          const ret = await retrieveCurriculumKnowledge({
            queryText: sampleTopic.title,
            courseId: sampleTopic.course_id,
            topicId: sampleTopic.id,
            topK: 3,
          });
          retrievalChunkCount = ret.chunks.length;
          retrievalOk = ret.chunks.length > 0 || Boolean(ret.topicContext);
        }

        // Optional live end-to-end AI probe (?probe=true)
        let liveProbe: {
          ran: boolean;
          ok: boolean;
          requestId?: string;
          responseTimeMs?: number;
          errorCategory?: string | null;
          message?: string;
        } = { ran: false, ok: false };

        if (req.query.probe === 'true') {
          try {
            const probeResult = await runAiTeachingAgent({
              userId: req.authUser?.uid,
              sessionId: 'owner_diagnostic_probe',
              courseId: sampleTopic?.course_id,
              topicId: sampleTopic?.id,
              mode: 'teach_me',
              stageIndex: 1,
              level: 'beginner',
              languageStyle: 'standard',
              bypassCache: true,
            });
            liveProbe = {
              ran: true,
              ok: Boolean(probeResult.reply && probeResult.reply.length > 20),
              requestId: probeResult.requestId,
              responseTimeMs: probeResult.responseTimeMs,
              errorCategory: null,
              message: `Valid Stage 1 response received (${probeResult.reply.length} chars).`,
            };
          } catch (probeErr) {
            liveProbe = {
              ran: true,
              ok: false,
              requestId: probeErr instanceof AiTeachingError ? probeErr.requestId : undefined,
              errorCategory: probeErr instanceof AiTeachingError ? probeErr.category : 'provider_unavailable',
              message: probeErr instanceof Error ? probeErr.message : 'Probe failed.',
            };
          }
        }

        const recentOkCount = telemetry.filter((t) => t.status === 'ok').length;
        const recentErrorCount = telemetry.filter((t) => t.status === 'error').length;
        const avgLatencyMs =
          recentOkCount > 0
            ? Math.round(
                telemetry
                  .filter((t) => t.status === 'ok')
                  .reduce((sum, t) => sum + t.responseTimeMs, 0) / recentOkCount
              )
            : 0;

        res.json({
          checks: {
            providerConfigured,
            backendReachable: true,
            databasePersistence: databaseOk,
            knowledgeRetrieval: retrievalOk,
            teachingEndpointWorking: liveProbe.ran
              ? liveProbe.ok
              : recentOkCount > 0 || providerConfigured,
            modelResponseValid: liveProbe.ran ? liveProbe.ok : recentOkCount > 0,
          },
          metrics: {
            activeKnowledgeChunks: summary.activeKnowledgeChunks,
            indexedTopics: summary.indexedTopics,
            publishedTopics: summary.publishedTopics,
            sampleRetrievalChunks: retrievalChunkCount,
            recentSuccesses: recentOkCount,
            recentErrors: recentErrorCount,
            avgLatencyMs,
          },
          liveProbe,
          telemetry,
        });
      } catch (err) {
        console.error('GET /api/admin/ai-diagnostics error:', err);
        res.status(500).json({ error: 'Unable to run AI diagnostics.' });
      }
    }
  );

  // =========================================================================
  // 4C. PYTHON REFERENCE CENTER LIVE EXECUTOR
  // =========================================================================
  router.post('/reference/run-python', async (req, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 8000) {
        res.status(400).json({ error: 'Provide valid Python code (1–8000 characters).' });
        return;
      }
      const sessionId = `ref_${generateId('py')}`;
      try {
        const output = await executeNotebookCode({
          sessionId,
          language: 'python',
          code,
        });
        res.json({
          stdout: output.stdout || '',
          stderr: output.stderr || '',
          exitCode: output.exitCode ?? 0,
          executionTimeMs: output.executionTimeMs ?? 0,
          output,
        });
      } finally {
        disposeNotebookKernel(sessionId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to execute Python example.',
      });
    }
  });

  router.post('/reference/run-java', async (req, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 12000) {
        res.status(400).json({ error: 'Provide valid Java code (1–12000 characters).' });
        return;
      }
      const sessionId = `ref_${generateId('java')}`;
      try {
        const output = await executeNotebookCode({
          sessionId,
          language: 'java',
          code,
        });
        res.json({
          stdout: output.stdout || '',
          stderr: output.stderr || '',
          exitCode: output.exitCode ?? 0,
          executionTimeMs: output.executionTimeMs ?? 0,
          output,
        });
      } finally {
        disposeNotebookKernel(sessionId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to execute Java example.',
      });
    }
  });

  // Live C++ (g++ C++17), HTML5, and CSS3 runners for topic examples & exercises
  router.post('/reference/run-cpp', async (req, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 16000) {
        res.status(400).json({ error: 'Provide valid C++ code (1–16000 characters).' });
        return;
      }
      const sessionId = `ref_${generateId('cpp')}`;
      try {
        const output = await executeNotebookCode({
          sessionId,
          language: 'cpp',
          code,
        });
        res.json({
          stdout: output.stdout || '',
          stderr: output.stderr || '',
          exitCode: output.exitCode ?? 0,
          executionTimeMs: output.executionTimeMs ?? 0,
          output,
        });
      } finally {
        disposeNotebookKernel(sessionId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to execute C++ example.',
      });
    }
  });

  router.post('/reference/run-html', async (req, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 20000) {
        res.status(400).json({ error: 'Provide valid HTML code (1–20000 characters).' });
        return;
      }
      const sessionId = `ref_${generateId('html')}`;
      try {
        const output = await executeNotebookCode({
          sessionId,
          language: 'html',
          code,
        });
        res.json({
          stdout: output.stdout || '',
          stderr: output.stderr || '',
          html: output.html || '',
          exitCode: output.exitCode ?? 0,
          executionTimeMs: output.executionTimeMs ?? 0,
          output,
        });
      } finally {
        disposeNotebookKernel(sessionId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to preview HTML example.',
      });
    }
  });

  router.post('/reference/run-css', async (req, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 20000) {
        res.status(400).json({ error: 'Provide valid CSS code (1–20000 characters).' });
        return;
      }
      const sessionId = `ref_${generateId('css')}`;
      try {
        const output = await executeNotebookCode({
          sessionId,
          language: 'css',
          code,
        });
        res.json({
          stdout: output.stdout || '',
          stderr: output.stderr || '',
          html: output.html || '',
          exitCode: output.exitCode ?? 0,
          executionTimeMs: output.executionTimeMs ?? 0,
          output,
        });
      } finally {
        disposeNotebookKernel(sessionId);
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to preview CSS example.',
      });
    }
  });

  // =========================================================================
  // 5. STUDENT ADAPTIVE LEARNING PROGRESS & TOPIC MASTERY
  // =========================================================================

  router.get(
    '/student/progress',
    requireAuthenticated,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const uid = req.authUser!.uid;
        const progress = queryAll<Record<string, unknown>>(
          db,
          `SELECT * FROM student_topic_progress WHERE user_id = ? ORDER BY updated_at DESC`,
          [uid]
        );
        const mastery = await getStudentMasteryList(uid);
        res.json({
          progress: progress.map((p) => ({
            courseId: String(p.course_id),
            topicId: String(p.topic_id),
            status: String(p.status),
            completed: Number(p.completed) === 1,
            lastAccessedAt: String(p.last_accessed_at),
          })),
          mastery,
        });
      } catch (err) {
        console.error('GET /api/student/progress error:', err);
        res.status(500).json({ error: 'Unable to load student progress.' });
      }
    }
  );

  router.get(
    '/student/topic-mastery',
    requireAuthenticated,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const mastery = await getStudentMasteryList(req.authUser!.uid);
        res.json({ mastery });
      } catch (err) {
        console.error('GET /api/student/topic-mastery error:', err);
        res.status(500).json({ error: 'Unable to load topic mastery.' });
      }
    }
  );

  router.post(
    '/student/lesson-complete',
    requireAuthenticated,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const uid = req.authUser!.uid;
        const body = req.body ?? {};
        const courseId = cleanString(body.courseId, 128);
        const topicId = cleanString(body.topicId, 128);
        const subtopicId = cleanString(body.subtopicId, 128) || null;
        if (!courseId || !topicId) {
          res.status(400).json({ error: 'courseId and topicId are required.' });
          return;
        }

        // Event types: 'view' (does NOT grant mastery!), 'exercise_attempt', 'knowledge_check'
        const eventType = cleanString(body.eventType, 40, 'exercise_attempt');
        const passed = Boolean(body.passed);
        const submittedCode = cleanString(body.submittedCode, 10000);
        const errorSummary = cleanString(body.errorSummary, 400);
        const feedback = cleanString(body.feedback, 600);
        const knowledgeCheckScore =
          typeof body.knowledgeCheckScore === 'number'
            ? Math.max(0, Math.min(100, Math.round(body.knowledgeCheckScore)))
            : null;
        const misunderstoodConcept = cleanString(body.misunderstoodConcept, 160);
        const now = new Date().toISOString();

        const existingMastery = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM student_topic_mastery WHERE user_id = ? AND topic_id = ?`,
          [uid, topicId]
        );

        let attempts = Number(existingMastery?.exercise_attempts || 0);
        let correct = Number(existingMastery?.correct_answers || 0);
        let incorrect = Number(existingMastery?.incorrect_answers || 0);
        let kcScore = Number(existingMastery?.knowledge_check_score || 0);
        let misunderstood: string[] = (() => {
          try {
            return existingMastery
              ? (JSON.parse(String(existingMastery.misunderstood_concepts_json || '[]')) as string[])
              : [];
          } catch {
            return [];
          }
        })();

        if (eventType === 'exercise_attempt') {
          attempts += 1;
          if (passed) {
            correct += 1;
          } else {
            incorrect += 1;
            if (misunderstoodConcept && !misunderstood.includes(misunderstoodConcept)) {
              misunderstood = [...misunderstood, misunderstoodConcept].slice(-8);
            } else if (errorSummary && !misunderstood.includes(errorSummary.slice(0, 80))) {
              misunderstood = [...misunderstood, errorSummary.slice(0, 80)].slice(-8);
            }
          }
          executeSql(
            db,
            `INSERT INTO exercise_attempts (id, user_id, topic_id, subtopic_id, submitted_code, passed, feedback, error_summary, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              generateId('att'),
              uid,
              topicId,
              subtopicId,
              submittedCode,
              passed ? 1 : 0,
              feedback,
              errorSummary,
              now,
            ]
          );
        } else if (eventType === 'knowledge_check' && knowledgeCheckScore !== null) {
          kcScore = Math.max(kcScore, knowledgeCheckScore);
          if (knowledgeCheckScore >= 70) {
            correct += 1;
          } else {
            incorrect += 1;
          }
          attempts += 1;
        }

        // Compute mastery strictly from verified exercise performance + knowledge checks
        // Never grant mastery merely for opening ('view') a lesson!
        const accuracyRatio = attempts > 0 ? correct / attempts : 0;
        const exerciseComponent =
          correct > 0 ? Math.min(70, Math.round(45 + accuracyRatio * 25)) : Math.min(20, attempts * 5);
        const kcComponent = Math.round((kcScore / 100) * 30);
        const masteryScore =
          eventType === 'view' && attempts === 0 && kcScore === 0
            ? Number(existingMastery?.mastery_score || 0)
            : Math.min(100, exerciseComponent + kcComponent + (correct > 0 && kcScore === 0 ? 15 : 0));

        const masteryLevel =
          masteryScore >= 80
            ? 'mastered'
            : masteryScore >= 60
            ? 'proficient'
            : masteryScore >= 30
            ? 'developing'
            : 'novice';

        const currentLevel =
          masteryScore >= 80 ? 'advanced' : masteryScore >= 45 ? 'intermediate' : 'beginner';

        const completed = passed || (knowledgeCheckScore !== null && knowledgeCheckScore >= 70);

        executeSql(
          db,
          `INSERT INTO student_topic_mastery (
            id, user_id, course_id, topic_id, mastery_score, mastery_level, current_level,
            exercise_attempts, correct_answers, incorrect_answers, knowledge_check_score,
            misunderstood_concepts_json, learning_preferences_json, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)
          ON CONFLICT(user_id, topic_id) DO UPDATE SET
            mastery_score = excluded.mastery_score,
            mastery_level = excluded.mastery_level,
            current_level = excluded.current_level,
            exercise_attempts = excluded.exercise_attempts,
            correct_answers = excluded.correct_answers,
            incorrect_answers = excluded.incorrect_answers,
            knowledge_check_score = excluded.knowledge_check_score,
            misunderstood_concepts_json = excluded.misunderstood_concepts_json,
            updated_at = excluded.updated_at`,
          [
            generateId('mast'),
            uid,
            courseId,
            topicId,
            masteryScore,
            masteryLevel,
            currentLevel,
            attempts,
            correct,
            incorrect,
            kcScore,
            JSON.stringify(misunderstood),
            now,
          ]
        );

        const existingProgress = queryOne<{ completed: number; subtopics_viewed_json: string }>(
          db,
          `SELECT completed, subtopics_viewed_json FROM student_topic_progress WHERE user_id = ? AND topic_id = ?`,
          [uid, topicId]
        );
        const alreadyCompleted = Number(existingProgress?.completed || 0) === 1;
        const viewedSubs: string[] = (() => {
          try {
            return existingProgress
              ? (JSON.parse(existingProgress.subtopics_viewed_json || '[]') as string[])
              : [];
          } catch {
            return [];
          }
        })();
        if (subtopicId && !viewedSubs.includes(subtopicId)) {
          viewedSubs.push(subtopicId);
        }

        executeSql(
          db,
          `INSERT INTO student_topic_progress (
            id, user_id, course_id, topic_id, subtopics_viewed_json, status, completed, last_accessed_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, topic_id) DO UPDATE SET
            subtopics_viewed_json = excluded.subtopics_viewed_json,
            status = excluded.status,
            completed = MAX(student_topic_progress.completed, excluded.completed),
            last_accessed_at = excluded.last_accessed_at,
            updated_at = excluded.updated_at`,
          [
            generateId('prog'),
            uid,
            courseId,
            topicId,
            JSON.stringify(viewedSubs),
            alreadyCompleted || completed ? 'completed' : 'in_progress',
            alreadyCompleted || completed ? 1 : 0,
            now,
            now,
          ]
        );
        persistDatabase();

        res.json({
          topicId,
          masteryScore,
          masteryLevel,
          currentLevel,
          exerciseAttempts: attempts,
          correctAnswers: correct,
          incorrectAnswers: incorrect,
          completed: alreadyCompleted || completed,
          misunderstoodConcepts: misunderstood,
        });
      } catch (err) {
        console.error('POST /api/student/lesson-complete error:', err);
        res.status(500).json({ error: 'Unable to record learning progress.' });
      }
    }
  );

  // Owner-only validated idempotent Python Masterclass importer (22 chapters)
  router.post(
    '/admin/import/python-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importPythonMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_python_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/python-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import Python Programming Masterclass.' });
      }
    }
  );

  // Owner-only validated idempotent Java Masterclass importer (12 chapters)
  router.post(
    '/admin/import/java-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importJavaMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_java_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/java-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import Java Programming Masterclass.' });
      }
    }
  );

  // Owner-only validated idempotent SQL Masterclass importer (5 chapters)
  router.post(
    '/admin/import/sql-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importSqlMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_sql_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/sql-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import SQL Programming Masterclass.' });
      }
    }
  );

  // Owner-only validated idempotent C++ Masterclass importer (11 chapters)
  router.post(
    '/admin/import/cpp-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importCppMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_cpp_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/cpp-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import C++ Programming Masterclass.' });
      }
    }
  );

  // Owner-only validated idempotent HTML5 Mastery importer (5 chapters)
  router.post(
    '/admin/import/html-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importHtmlMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_html_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/html-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import HTML5 Mastery Course.' });
      }
    }
  );

  // Owner-only validated idempotent CSS3 Mastery importer (4 chapters)
  router.post(
    '/admin/import/css-masterclass',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const requestedMode = req.body?.mode === 'draft' ? 'draft' : 'published';
        const result = await importCssMasterclassCurriculum({
          mode: requestedMode,
          actorEmail: req.authUser!.email,
          triggerSync: requestedMode === 'published',
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.import_css_masterclass',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            mode: result.mode,
            created: result.created,
            skipped: result.skipped,
            validation: result.validation,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/import/css-masterclass error:', err);
        res.status(500).json({ error: 'Unable to import CSS3 Mastery Course.' });
      }
    }
  );

  // Owner-only Subject Document sync: pushes ordered Firestore Subject Docs directly into the live curriculum & AI Teacher
  router.post(
    '/admin/subject-docs/sync',
    requireOwner,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const body = req.body || {};
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const topics = Array.isArray(body.topics)
          ? (body.topics as SubjectDocTopicSyncInput[])
          : [];

        if (title.length < 2) {
          res.status(400).json({ error: 'Subject title must be at least 2 characters.' });
          return;
        }
        if (topics.length === 0) {
          res.status(400).json({ error: 'Provide at least one parsed topic in the subject document.' });
          return;
        }

        const result = await syncSubjectDocToCurriculum({
          subjectId: String(body.subjectId || title),
          slug: String(body.slug || title),
          title,
          category: String(body.category || 'Python'),
          technology: String(body.technology || body.category || 'Python'),
          difficulty:
            body.difficulty === 'Intermediate' || body.difficulty === 'Advanced'
              ? body.difficulty
              : 'Beginner',
          description: String(body.description || ''),
          courseId: String(body.courseId || body.subjectId || title),
          status: body.status === 'draft' ? 'draft' : 'published',
          topics,
          actorEmail: req.authUser!.email,
        });

        await recordAuditLog({
          actorUid: req.authUser!.uid,
          actorEmail: req.authUser!.email,
          action: 'curriculum.sync_subject_doc',
          entityType: 'course',
          entityId: result.courseId,
          details: {
            chaptersSynced: result.chaptersSynced,
            topicsSynced: result.topicsSynced,
            chunksIndexed: result.chunksIndexed,
          },
        });

        res.json(result);
      } catch (err) {
        console.error('POST /api/admin/subject-docs/sync error:', err);
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Unable to synchronize subject document into the AI Teacher.',
        });
      }
    }
  );

  router.use(createClassroomRouter());

  // Ensure unmatched /api/* endpoints always return JSON 404 instead of SPA HTML
  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return router;
}
