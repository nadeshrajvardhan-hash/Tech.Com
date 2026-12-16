import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import { CORE_COURSES } from '../src/data/catalog.ts';
import type {
  AdminAuditLog,
  ContentBlock,
  ContentStatus,
  CurriculumChapter,
  CurriculumCourse,
  CurriculumSubtopic,
  CurriculumTopic,
  DifficultyLevel,
  KnowledgeSyncJob,
  StudentTopicMasteryRecord,
  SubtopicCodeExample,
  SubtopicExercise,
  SyncStatus,
} from './types.ts';

let dbInstance: Database | null = null;
let dbFilePath = path.resolve(process.cwd(), '.data', 'kestrel-curriculum.sqlite');

export function setDatabaseFilePath(customPath: string): void {
  dbFilePath = customPath;
  dbInstance = null;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || `item-${Date.now().toString(36)}`
  );
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;

export function persistDatabase(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!dbInstance || dbFilePath === ':memory:') return;
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = dbInstance.export();
  const tmpPath = `${dbFilePath}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, dbFilePath);
}

export function schedulePersistDatabase(delayMs = 300): void {
  if (!dbInstance || dbFilePath === ':memory:') return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      persistDatabase();
    } catch {
      // non-fatal background flush
    }
  }, delayMs);
}

export function queryAll<T = Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as unknown as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne<T = Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows[0] ?? null;
}

export function executeSql(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): void {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    stmt.step();
  } finally {
    stmt.free();
  }
}

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  short_description TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Python',
  technology TEXT NOT NULL DEFAULT 'Python',
  difficulty TEXT NOT NULL DEFAULT 'Beginner',
  duration_hours REAL NOT NULL DEFAULT 3,
  instructor_name TEXT NOT NULL DEFAULT 'Kestrel Faculty',
  instructor_role TEXT NOT NULL DEFAULT 'Lead Instructor',
  instructor_bio TEXT NOT NULL DEFAULT '',
  enrollment_count INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 4.9,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_new INTEGER NOT NULL DEFAULT 0,
  image TEXT DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#059669',
  status TEXT NOT NULL DEFAULT 'published',
  sort_order INTEGER NOT NULL DEFAULT 0,
  learning_outcomes_json TEXT NOT NULL DEFAULT '[]',
  prerequisites_json TEXT NOT NULL DEFAULT '[]',
  skills_json TEXT NOT NULL DEFAULT '[]',
  faq_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chapters (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'Beginner',
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  xp_reward INTEGER NOT NULL DEFAULT 100,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  learning_objectives_json TEXT NOT NULL DEFAULT '[]',
  prerequisites_json TEXT NOT NULL DEFAULT '[]',
  important_concepts_json TEXT NOT NULL DEFAULT '[]',
  real_world_apps_json TEXT NOT NULL DEFAULT '[]',
  content_blocks_json TEXT NOT NULL DEFAULT '[]',
  code_example_json TEXT DEFAULT NULL,
  exercise_json TEXT DEFAULT NULL,
  quiz_json TEXT DEFAULT NULL,
  current_revision_id TEXT DEFAULT NULL,
  current_revision_number INTEGER NOT NULL DEFAULT 0,
  synced_revision_id TEXT DEFAULT NULL,
  synced_revision_number INTEGER NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'draft',
  last_synced_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subtopics (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  title TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  content_blocks_json TEXT NOT NULL DEFAULT '[]',
  code_examples_json TEXT NOT NULL DEFAULT '[]',
  exercise_json TEXT DEFAULT NULL,
  hints_json TEXT NOT NULL DEFAULT '[]',
  solution TEXT NOT NULL DEFAULT '',
  references_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_content (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  revision_id TEXT NOT NULL,
  content_blocks_json TEXT NOT NULL DEFAULT '[]',
  markdown_body TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS code_examples (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  language TEXT NOT NULL DEFAULT 'python',
  title TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  language TEXT NOT NULL DEFAULT 'python',
  prompt TEXT NOT NULL DEFAULT '',
  instructions_json TEXT NOT NULL DEFAULT '[]',
  starter_code TEXT NOT NULL DEFAULT '',
  solution_code TEXT NOT NULL DEFAULT '',
  hints_json TEXT NOT NULL DEFAULT '[]',
  sql_setup TEXT DEFAULT NULL,
  expected_output_json TEXT DEFAULT NULL,
  expected_sql_json TEXT DEFAULT NULL,
  test_description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'Beginner',
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS curriculum_revisions (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TEXT NOT NULL,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  revision_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  chunk_type TEXT NOT NULL DEFAULT 'concept',
  content TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS content_embeddings (
  id TEXT PRIMARY KEY,
  chunk_id TEXT NOT NULL,
  model TEXT NOT NULL,
  dimensions INTEGER NOT NULL,
  vector_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (chunk_id) REFERENCES knowledge_chunks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS knowledge_sync_jobs (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  scope TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_title TEXT NOT NULL DEFAULT '',
  revision_id TEXT DEFAULT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  last_error TEXT DEFAULT NULL,
  chunks_indexed INTEGER NOT NULL DEFAULT 0,
  started_at TEXT DEFAULT NULL,
  completed_at TEXT DEFAULT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'topic',
  target_id TEXT NOT NULL,
  target_title TEXT NOT NULL DEFAULT '',
  revision_id TEXT DEFAULT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  processed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_response_cache (
  cache_key TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL,
  revision_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  response_text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_topic_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  subtopics_viewed_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'in_progress',
  completed INTEGER NOT NULL DEFAULT 0,
  last_accessed_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, topic_id)
);

CREATE TABLE IF NOT EXISTS student_topic_mastery (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  mastery_score INTEGER NOT NULL DEFAULT 0,
  mastery_level TEXT NOT NULL DEFAULT 'novice',
  current_level TEXT NOT NULL DEFAULT 'beginner',
  exercise_attempts INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  incorrect_answers INTEGER NOT NULL DEFAULT 0,
  knowledge_check_score INTEGER NOT NULL DEFAULT 0,
  misunderstood_concepts_json TEXT NOT NULL DEFAULT '[]',
  learning_preferences_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, topic_id)
);

CREATE TABLE IF NOT EXISTS exercise_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  submitted_code TEXT NOT NULL DEFAULT '',
  passed INTEGER NOT NULL DEFAULT 0,
  feedback TEXT NOT NULL DEFAULT '',
  error_summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT DEFAULT NULL,
  topic_id TEXT DEFAULT NULL,
  subtopic_id TEXT DEFAULT NULL,
  title TEXT NOT NULL DEFAULT 'AI Teaching Session',
  mode TEXT NOT NULL DEFAULT 'teach_me',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'teach_me',
  sources_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  left_width_percent INTEGER NOT NULL DEFAULT 40,
  left_collapsed INTEGER NOT NULL DEFAULT 0,
  active_workspace_mode TEXT NOT NULL DEFAULT 'visual',
  current_teaching_stage INTEGER NOT NULL DEFAULT 1,
  completed_stages_json TEXT NOT NULL DEFAULT '[]',
  paused INTEGER NOT NULL DEFAULT 0,
  language_style TEXT NOT NULL DEFAULT 'standard',
  level TEXT NOT NULL DEFAULT 'beginner',
  feed_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_teaching_telemetry (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  session_id TEXT DEFAULT NULL,
  user_id TEXT NOT NULL DEFAULT 'anonymous',
  course_id TEXT DEFAULT NULL,
  topic_id TEXT DEFAULT NULL,
  stage_number INTEGER DEFAULT NULL,
  mode TEXT NOT NULL DEFAULT 'teach_me',
  status TEXT NOT NULL DEFAULT 'ok',
  response_time_ms INTEGER NOT NULL DEFAULT 0,
  error_category TEXT DEFAULT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notebooks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  subtopic_id TEXT DEFAULT NULL,
  title TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'python',
  cells_json TEXT NOT NULL DEFAULT '[]',
  execution_history_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS topic_workspace_configs (
  topic_id TEXT PRIMARY KEY,
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classroom_exercise_submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  exercise_type TEXT NOT NULL,
  submitted_payload_json TEXT NOT NULL DEFAULT '{}',
  passed INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  feedback TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chapters_course ON chapters(course_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_topics_chapter ON topics(chapter_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_subtopics_topic ON subtopics(topic_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_chunks_topic_active ON knowledge_chunks(topic_id, is_active);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_status ON knowledge_sync_jobs(status, created_at);
CREATE INDEX IF NOT EXISTS idx_outbox_processed ON sync_outbox(processed, created_at);
CREATE INDEX IF NOT EXISTS idx_notebooks_user_topic ON notebooks(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_topic ON learning_sessions(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_ex_sub_user_topic ON classroom_exercise_submissions(user_id, topic_id);
CREATE INDEX IF NOT EXISTS idx_ai_telemetry_created ON ai_teaching_telemetry(created_at);
`;

export const SPARSE_PLACEHOLDER_COURSE_IDS = [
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
] as const;

export function pruneSparsePlaceholderCourses(
  db: Database,
  minTopicsToKeep = 6
): string[] {
  const removed: string[] = [];
  const placeholders = SPARSE_PLACEHOLDER_COURSE_IDS.map(() => '?').join(', ');
  const candidates = queryAll<{ id: string; slug: string }>(
    db,
    `SELECT id, slug FROM courses WHERE id IN (${placeholders}) OR slug IN (${placeholders})`,
    [...SPARSE_PLACEHOLDER_COURSE_IDS, ...SPARSE_PLACEHOLDER_COURSE_IDS]
  );

  if (candidates.length === 0) return removed;

  db.run('BEGIN TRANSACTION');
  try {
    for (const course of candidates) {
      const countRow = queryOne<{ cnt: number }>(
        db,
        `SELECT COUNT(*) AS cnt FROM topics WHERE course_id = ?`,
        [course.id]
      );
      const topicCount = Number(countRow?.cnt ?? 0);
      if (topicCount >= minTopicsToKeep) continue;

      const topicIds = queryAll<{ id: string }>(
        db,
        `SELECT id FROM topics WHERE course_id = ?`,
        [course.id]
      ).map((r) => r.id);

      const chunkIds = queryAll<{ id: string }>(
        db,
        `SELECT id FROM knowledge_chunks WHERE course_id = ?`,
        [course.id]
      ).map((r) => r.id);

      for (const chunkId of chunkIds) {
        executeSql(db, `DELETE FROM content_embeddings WHERE chunk_id = ?`, [chunkId]);
      }
      executeSql(db, `DELETE FROM knowledge_chunks WHERE course_id = ?`, [course.id]);

      for (const topicId of topicIds) {
        executeSql(db, `DELETE FROM ai_response_cache WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM topic_workspace_configs WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM sync_outbox WHERE target_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM learning_content WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM code_examples WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM exercises WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM curriculum_revisions WHERE topic_id = ?`, [topicId]);
        executeSql(db, `DELETE FROM subtopics WHERE topic_id = ?`, [topicId]);
      }

      executeSql(db, `DELETE FROM sync_outbox WHERE target_id = ?`, [course.id]);
      executeSql(db, `DELETE FROM topics WHERE course_id = ?`, [course.id]);
      executeSql(db, `DELETE FROM chapters WHERE course_id = ?`, [course.id]);
      executeSql(db, `DELETE FROM courses WHERE id = ?`, [course.id]);
      removed.push(course.id);
    }
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return removed;
}

function seedCoreCoursesIfEmpty(db: Database): void {
  // Sparse placeholder courses are only seeded during automated test runs;
  // dev/prod keep full curricula (Python Programming Masterclass + owner-uploaded subject docs).
  if (process.env.NODE_ENV !== 'test') return;

  const existing = queryOne<{ cnt: number }>(db, 'SELECT COUNT(*) AS cnt FROM courses');
  if (existing && Number(existing.cnt) > 0) return;

  const now = new Date().toISOString();
  db.run('BEGIN TRANSACTION');
  try {
    CORE_COURSES.forEach((course, courseIdx) => {
      executeSql(
        db,
        `INSERT INTO courses (
          id, slug, title, short_description, description, category, technology,
          difficulty, duration_hours, instructor_name, instructor_role, instructor_bio,
          enrollment_count, rating, is_featured, is_new, image, accent_color, status,
          sort_order, learning_outcomes_json, prerequisites_json, skills_json, faq_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          course.id,
          course.slug,
          course.title,
          course.shortDescription,
          course.description,
          course.category,
          course.technology,
          course.difficulty,
          course.durationHours,
          course.instructor.name,
          course.instructor.role,
          course.instructor.bio,
          course.enrollmentCount,
          course.rating,
          course.isFeatured ? 1 : 0,
          course.isNew ? 1 : 0,
          course.image || '',
          course.accentColor || '#059669',
          'published',
          courseIdx,
          JSON.stringify(course.learningOutcomes || []),
          JSON.stringify(course.prerequisites || []),
          JSON.stringify(course.skills || []),
          JSON.stringify(course.faq || []),
          now,
          now,
        ]
      );

      course.chapters.forEach((chapter, chapterIdx) => {
        executeSql(
          db,
          `INSERT INTO chapters (id, course_id, title, description, sort_order, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'published', ?, ?)`,
          [chapter.id, course.id, chapter.title, chapter.description, chapterIdx, now, now]
        );

        chapter.lessons.forEach((lesson, lessonIdx) => {
          const revId = generateId('rev');
          const prevLessonTitle =
            lessonIdx > 0 ? chapter.lessons[lessonIdx - 1].title : null;
          const prereqs = prevLessonTitle
            ? [prevLessonTitle]
            : course.prerequisites.slice(0, 2);

          const objectives = [
            `Understand the fundamentals and internal mechanics of ${lesson.title}`,
            `Write and test ${course.technology} code applying ${lesson.title} to realistic data`,
            `Recognize and prevent common production bugs in ${course.technology}`,
          ];

          const concepts = lesson.theory.slice(0, 3);
          const realWorldApps = [
            `Used in production ${course.category} pipelines for reliable automation and analytics.`,
            `Applied by engineering teams when building scalable ${course.technology} services.`,
          ];

          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: lesson.title },
            ...lesson.theory.map((t) => ({ type: 'paragraph' as const, text: t })),
          ];
          if (lesson.codeExample) {
            contentBlocks.push({
              type: 'code',
              language: lesson.codeExample.language,
              code: lesson.codeExample.code,
              caption: lesson.codeExample.caption,
            });
          }

          const codeExampleObj: SubtopicCodeExample | null = lesson.codeExample
            ? {
                language: lesson.codeExample.language,
                title: `${lesson.title} Example`,
                code: lesson.codeExample.code,
                caption: lesson.codeExample.caption,
              }
            : null;

          executeSql(
            db,
            `INSERT INTO topics (
              id, course_id, chapter_id, slug, title, summary, description, difficulty,
              duration_minutes, xp_reward, sort_order, status, learning_objectives_json,
              prerequisites_json, important_concepts_json, real_world_apps_json,
              content_blocks_json, code_example_json, exercise_json, quiz_json,
              current_revision_id, current_revision_number, synced_revision_id,
              synced_revision_number, sync_status, last_synced_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL, 0, 'pending', NULL, ?, ?)`,
            [
              lesson.id,
              course.id,
              chapter.id,
              lesson.id,
              lesson.title,
              lesson.summary,
              lesson.theory.join('\n\n'),
              course.difficulty,
              lesson.durationMinutes,
              lesson.xpReward,
              lessonIdx,
              JSON.stringify(objectives),
              JSON.stringify(prereqs),
              JSON.stringify(concepts),
              JSON.stringify(realWorldApps),
              JSON.stringify(contentBlocks),
              codeExampleObj ? JSON.stringify(codeExampleObj) : null,
              lesson.exercise ? JSON.stringify(lesson.exercise) : null,
              lesson.quiz ? JSON.stringify(lesson.quiz) : null,
              revId,
              now,
              now,
            ]
          );

          // Create two structured subtopics per seeded lesson so the full 4-level hierarchy
          // (Course -> Chapter -> Topic -> Subtopic) is rich out of the box
          const sub1Id = `${lesson.id}-sub-1`;
          const sub2Id = `${lesson.id}-sub-2`;

          executeSql(
            db,
            `INSERT INTO subtopics (
              id, topic_id, title, explanation, sort_order, content_blocks_json,
              code_examples_json, exercise_json, hints_json, solution, references_json,
              created_at, updated_at
            ) VALUES (?, ?, ?, ?, 0, ?, ?, NULL, ?, '', '[]', ?, ?)`,
            [
              sub1Id,
              lesson.id,
              'Core Concepts & Syntax',
              lesson.theory[0] || lesson.summary,
              JSON.stringify(contentBlocks),
              codeExampleObj ? JSON.stringify([codeExampleObj]) : '[]',
              lesson.exercise ? JSON.stringify([lesson.exercise.hint]) : '[]',
              now,
              now,
            ]
          );

          executeSql(
            db,
            `INSERT INTO subtopics (
              id, topic_id, title, explanation, sort_order, content_blocks_json,
              code_examples_json, exercise_json, hints_json, solution, references_json,
              created_at, updated_at
            ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, '[]', ?, ?)`,
            [
              sub2Id,
              lesson.id,
              lesson.exercise ? 'Guided Practice & Application' : 'Knowledge Check & Review',
              lesson.theory[1] ||
                `Apply ${lesson.title} directly in the browser coding environment and verify all automated checks.`,
              JSON.stringify([
                {
                  type: 'paragraph',
                  text:
                    lesson.theory[1] ||
                    lesson.exercise?.prompt ||
                    lesson.summary,
                },
              ]),
              codeExampleObj ? JSON.stringify([codeExampleObj]) : '[]',
              lesson.exercise ? JSON.stringify(lesson.exercise) : null,
              lesson.exercise ? JSON.stringify([lesson.exercise.hint]) : '[]',
              lesson.exercise?.solutionCode || '',
              now,
              now,
            ]
          );

          if (codeExampleObj) {
            executeSql(
              db,
              `INSERT INTO code_examples (id, topic_id, subtopic_id, language, title, code, caption, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
              [
                generateId('exmp'),
                lesson.id,
                sub1Id,
                codeExampleObj.language,
                codeExampleObj.title,
                codeExampleObj.code,
                codeExampleObj.caption,
              ]
            );
          }

          if (lesson.exercise) {
            executeSql(
              db,
              `INSERT INTO exercises (
                id, topic_id, subtopic_id, language, prompt, instructions_json,
                starter_code, solution_code, hints_json, sql_setup,
                expected_output_json, expected_sql_json, test_description, difficulty
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                generateId('exer'),
                lesson.id,
                sub2Id,
                lesson.exercise.language,
                lesson.exercise.prompt,
                JSON.stringify(lesson.exercise.instructions || []),
                lesson.exercise.starterCode,
                lesson.exercise.solutionCode,
                JSON.stringify([lesson.exercise.hint]),
                lesson.exercise.sqlSetup || null,
                JSON.stringify(lesson.exercise.expectedOutputContains || []),
                JSON.stringify({
                  columns: lesson.exercise.expectedSqlColumns,
                  rowCount: lesson.exercise.expectedSqlRowCount,
                  firstCell: lesson.exercise.expectedSqlFirstCell,
                }),
                lesson.exercise.testDescription,
                course.difficulty,
              ]
            );
          }

          const snapshot = {
            topicId: lesson.id,
            title: lesson.title,
            summary: lesson.summary,
            theory: lesson.theory,
            subtopics: [sub1Id, sub2Id],
          };

          executeSql(
            db,
            `INSERT INTO curriculum_revisions (id, topic_id, revision_number, snapshot_json, status, created_by, created_at)
             VALUES (?, ?, 1, ?, 'active', 'seed', ?)`,
            [revId, lesson.id, JSON.stringify(snapshot), now]
          );

          executeSql(
            db,
            `INSERT INTO learning_content (id, topic_id, subtopic_id, revision_id, content_blocks_json, markdown_body, created_at)
             VALUES (?, ?, NULL, ?, ?, ?, ?)`,
            [
              generateId('lc'),
              lesson.id,
              revId,
              JSON.stringify(contentBlocks),
              lesson.theory.join('\n\n'),
              now,
            ]
          );

          executeSql(
            db,
            `INSERT INTO sync_outbox (id, event_type, scope, target_id, target_title, revision_id, payload_json, processed, created_at)
             VALUES (?, 'publish', 'topic', ?, ?, ?, ?, 0, ?)`,
            [
              generateId('outbox'),
              lesson.id,
              lesson.title,
              revId,
              JSON.stringify({ courseId: course.id, chapterId: chapter.id }),
              now,
            ]
          );
        });
      });
    });

    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const wasmPath = path.resolve(
    process.cwd(),
    'node_modules',
    'sql.js',
    'dist',
    'sql-wasm.wasm'
  );
  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });

  if (dbFilePath !== ':memory:' && fs.existsSync(dbFilePath)) {
    const fileBuffer = fs.readFileSync(dbFilePath);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(SCHEMA_SQL);
  // Safe column migration for pre-existing learning_sessions tables
  try {
    const cols = queryAll<{ name: string }>(dbInstance, `PRAGMA table_info(learning_sessions)`);
    if (!cols.some((c) => c.name === 'feed_json')) {
      dbInstance.run(`ALTER TABLE learning_sessions ADD COLUMN feed_json TEXT NOT NULL DEFAULT '[]'`);
    }
  } catch {
    // ignore if already migrated
  }
  seedCoreCoursesIfEmpty(dbInstance);
  if (process.env.NODE_ENV !== 'test') {
    pruneSparsePlaceholderCourses(dbInstance);
  }
  // Ensure the full 22-chapter Python Masterclass is always listed first
  try {
    executeSql(
      dbInstance,
      `UPDATE courses SET sort_order = -1 WHERE id = 'python-masterclass' AND sort_order >= 0`
    );
  } catch {
    // ignore if not seeded
  }
  persistDatabase();
  return dbInstance;
}

// --- Tree Hydration Helpers ---

export async function getCurriculumTree(options: {
  publishedOnly: boolean;
}): Promise<CurriculumCourse[]> {
  const db = await getDb();
  const courseSql = options.publishedOnly
    ? `SELECT * FROM courses WHERE status = 'published' ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM courses WHERE status != 'deleted' ORDER BY sort_order ASC, created_at ASC`;

  const chapterSql = options.publishedOnly
    ? `SELECT * FROM chapters WHERE status = 'published' ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM chapters WHERE status != 'deleted' ORDER BY sort_order ASC, created_at ASC`;

  const topicSql = options.publishedOnly
    ? `SELECT * FROM topics WHERE status = 'published' ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM topics WHERE status != 'deleted' ORDER BY sort_order ASC, created_at ASC`;

  const subtopicSql = `SELECT * FROM subtopics ORDER BY sort_order ASC, created_at ASC`;

  const courseRows = queryAll<Record<string, unknown>>(db, courseSql);
  const chapterRows = queryAll<Record<string, unknown>>(db, chapterSql);
  const topicRows = queryAll<Record<string, unknown>>(db, topicSql);
  const subtopicRows = queryAll<Record<string, unknown>>(db, subtopicSql);

  const subtopicsByTopic = new Map<string, CurriculumSubtopic[]>();
  for (const row of subtopicRows) {
    const topicId = String(row.topic_id);
    const list = subtopicsByTopic.get(topicId) || [];
    list.push({
      id: String(row.id),
      topicId,
      title: String(row.title),
      explanation: String(row.explanation || ''),
      sortOrder: Number(row.sort_order || 0),
      contentBlocks: safeJsonParse<ContentBlock[]>(row.content_blocks_json, []),
      codeExamples: safeJsonParse<SubtopicCodeExample[]>(row.code_examples_json, []),
      exercise: safeJsonParse<SubtopicExercise | null>(row.exercise_json, null),
      hints: safeJsonParse<string[]>(row.hints_json, []),
      solution: String(row.solution || ''),
      references: safeJsonParse<{ label: string; url: string }[]>(row.references_json, []),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    });
    subtopicsByTopic.set(topicId, list);
  }

  const topicsByChapter = new Map<string, CurriculumTopic[]>();
  for (const row of topicRows) {
    const chapterId = String(row.chapter_id);
    const topicId = String(row.id);
    const list = topicsByChapter.get(chapterId) || [];
    list.push({
      id: topicId,
      courseId: String(row.course_id),
      chapterId,
      slug: String(row.slug),
      title: String(row.title),
      summary: String(row.summary || ''),
      description: String(row.description || ''),
      difficulty: (row.difficulty as DifficultyLevel) || 'Beginner',
      durationMinutes: Number(row.duration_minutes || 15),
      xpReward: Number(row.xp_reward || 100),
      sortOrder: Number(row.sort_order || 0),
      status: (row.status as ContentStatus) || 'draft',
      learningObjectives: safeJsonParse<string[]>(row.learning_objectives_json, []),
      prerequisites: safeJsonParse<string[]>(row.prerequisites_json, []),
      importantConcepts: safeJsonParse<string[]>(row.important_concepts_json, []),
      realWorldApplications: safeJsonParse<string[]>(row.real_world_apps_json, []),
      contentBlocks: safeJsonParse<ContentBlock[]>(row.content_blocks_json, []),
      codeExample: safeJsonParse<SubtopicCodeExample | null>(row.code_example_json, null),
      exercise: safeJsonParse<SubtopicExercise | null>(row.exercise_json, null),
      quiz: safeJsonParse(row.quiz_json, null),
      currentRevisionId: row.current_revision_id ? String(row.current_revision_id) : null,
      currentRevisionNumber: Number(row.current_revision_number || 0),
      syncedRevisionId: row.synced_revision_id ? String(row.synced_revision_id) : null,
      syncedRevisionNumber: Number(row.synced_revision_number || 0),
      syncStatus: (row.sync_status as SyncStatus) || 'draft',
      lastSyncedAt: row.last_synced_at ? String(row.last_synced_at) : null,
      subtopics: subtopicsByTopic.get(topicId) || [],
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    });
    topicsByChapter.set(chapterId, list);
  }

  const chaptersByCourse = new Map<string, CurriculumChapter[]>();
  for (const row of chapterRows) {
    const courseId = String(row.course_id);
    const chapterId = String(row.id);
    const list = chaptersByCourse.get(courseId) || [];
    list.push({
      id: chapterId,
      courseId,
      title: String(row.title),
      description: String(row.description || ''),
      sortOrder: Number(row.sort_order || 0),
      status: (row.status as ContentStatus) || 'published',
      topics: topicsByChapter.get(chapterId) || [],
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    });
    chaptersByCourse.set(courseId, list);
  }

  return courseRows.map((row) => {
    const id = String(row.id);
    return {
      id,
      slug: String(row.slug),
      title: String(row.title),
      shortDescription: String(row.short_description || ''),
      description: String(row.description || ''),
      category: String(row.category || 'Python'),
      technology: String(row.technology || 'Python'),
      difficulty: (row.difficulty as DifficultyLevel) || 'Beginner',
      durationHours: Number(row.duration_hours || 3),
      instructor: {
        name: String(row.instructor_name || 'Kestrel Faculty'),
        role: String(row.instructor_role || 'Instructor'),
        bio: String(row.instructor_bio || ''),
      },
      enrollmentCount: Number(row.enrollment_count || 0),
      rating: Number(row.rating || 4.9),
      isFeatured: Number(row.is_featured) === 1,
      isNew: Number(row.is_new) === 1,
      image: row.image ? String(row.image) : undefined,
      accentColor: String(row.accent_color || '#059669'),
      status: (row.status as ContentStatus) || 'published',
      sortOrder: Number(row.sort_order || 0),
      learningOutcomes: safeJsonParse<string[]>(row.learning_outcomes_json, []),
      prerequisites: safeJsonParse<string[]>(row.prerequisites_json, []),
      skills: safeJsonParse<string[]>(row.skills_json, []),
      faq: safeJsonParse<{ q: string; a: string }[]>(row.faq_json, []),
      chapters: chaptersByCourse.get(id) || [],
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const db = await getDb();
  executeSql(
    db,
    `INSERT INTO admin_audit_logs (id, actor_uid, actor_email, action, entity_type, entity_id, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      generateId('audit'),
      params.actorUid,
      params.actorEmail,
      params.action,
      params.entityType,
      params.entityId,
      JSON.stringify(params.details || {}),
      new Date().toISOString(),
    ]
  );
  persistDatabase();
}

export async function getRecentAuditLogs(limitCount = 40): Promise<AdminAuditLog[]> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?`,
    [limitCount]
  );
  return rows.map((r) => ({
    id: String(r.id),
    actorUid: String(r.actor_uid),
    actorEmail: String(r.actor_email),
    action: String(r.action),
    entityType: String(r.entity_type),
    entityId: String(r.entity_id),
    details: safeJsonParse<Record<string, unknown>>(r.details_json, {}),
    createdAt: String(r.created_at),
  }));
}

export async function getSyncJobs(limitCount = 60): Promise<KnowledgeSyncJob[]> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM knowledge_sync_jobs ORDER BY created_at DESC LIMIT ?`,
    [limitCount]
  );
  return rows.map((r) => ({
    id: String(r.id),
    idempotencyKey: String(r.idempotency_key),
    eventType: r.event_type as KnowledgeSyncJob['eventType'],
    scope: r.scope as KnowledgeSyncJob['scope'],
    targetId: String(r.target_id),
    targetTitle: String(r.target_title || ''),
    revisionId: r.revision_id ? String(r.revision_id) : null,
    status: r.status as KnowledgeSyncJob['status'],
    attempts: Number(r.attempts || 0),
    maxAttempts: Number(r.max_attempts || 3),
    lastError: r.last_error ? String(r.last_error) : null,
    chunksIndexed: Number(r.chunks_indexed || 0),
    startedAt: r.started_at ? String(r.started_at) : null,
    completedAt: r.completed_at ? String(r.completed_at) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export async function getStudentMasteryList(
  userId: string
): Promise<StudentTopicMasteryRecord[]> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    `SELECT m.*, p.completed
     FROM student_topic_mastery m
     LEFT JOIN student_topic_progress p
       ON p.user_id = m.user_id AND p.topic_id = m.topic_id
     WHERE m.user_id = ?
     ORDER BY m.updated_at DESC`,
    [userId]
  );
  return rows.map((r) => ({
    userId: String(r.user_id),
    courseId: String(r.course_id),
    topicId: String(r.topic_id),
    masteryScore: Number(r.mastery_score || 0),
    masteryLevel: (r.mastery_level as StudentTopicMasteryRecord['masteryLevel']) || 'novice',
    currentLevel: (r.current_level as StudentTopicMasteryRecord['currentLevel']) || 'beginner',
    exerciseAttempts: Number(r.exercise_attempts || 0),
    correctAnswers: Number(r.correct_answers || 0),
    incorrectAnswers: Number(r.incorrect_answers || 0),
    knowledgeCheckScore: Number(r.knowledge_check_score || 0),
    misunderstoodConcepts: safeJsonParse<string[]>(r.misunderstood_concepts_json, []),
    learningPreferences: safeJsonParse(r.learning_preferences_json, {}),
    completed: Number(r.completed || 0) === 1,
    updatedAt: String(r.updated_at),
  }));
}

export async function recordAiTelemetry(params: {
  requestId: string;
  sessionId?: string | null;
  userId?: string;
  courseId?: string | null;
  topicId?: string | null;
  stageNumber?: number | null;
  mode: string;
  status: 'ok' | 'error';
  responseTimeMs: number;
  errorCategory?: string | null;
  retryCount?: number;
}): Promise<void> {
  try {
    const db = await getDb();
    executeSql(
      db,
      `INSERT INTO ai_teaching_telemetry (
        id, request_id, session_id, user_id, course_id, topic_id, stage_number,
        mode, status, response_time_ms, error_category, retry_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        generateId('tel'),
        params.requestId,
        params.sessionId ?? null,
        params.userId || 'anonymous',
        params.courseId ?? null,
        params.topicId ?? null,
        params.stageNumber ?? null,
        params.mode,
        params.status,
        Math.max(0, Math.round(params.responseTimeMs)),
        params.errorCategory ?? null,
        params.retryCount ?? 0,
        new Date().toISOString(),
      ]
    );
    schedulePersistDatabase();
  } catch {
    // non-fatal observability log
  }
}

export async function getRecentAiTelemetry(limitCount = 40) {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    `SELECT * FROM ai_teaching_telemetry ORDER BY created_at DESC LIMIT ?`,
    [limitCount]
  );
  return rows.map((r) => ({
    id: String(r.id),
    requestId: String(r.request_id),
    sessionId: r.session_id ? String(r.session_id) : null,
    userId: String(r.user_id || 'anonymous'),
    courseId: r.course_id ? String(r.course_id) : null,
    topicId: r.topic_id ? String(r.topic_id) : null,
    stageNumber: r.stage_number !== null && r.stage_number !== undefined ? Number(r.stage_number) : null,
    mode: String(r.mode || 'teach_me'),
    status: (r.status === 'error' ? 'error' : 'ok') as 'ok' | 'error',
    responseTimeMs: Number(r.response_time_ms || 0),
    errorCategory: r.error_category ? String(r.error_category) : null,
    retryCount: Number(r.retry_count || 0),
    createdAt: String(r.created_at),
  }));
}
