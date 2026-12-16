import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryAll,
  queryOne,
} from './db.ts';
import { computeLocalDeterministicVector, scheduleBackgroundSync } from './knowledge.ts';
import {
  SQL_MASTERY_GUIDE_CHAPTERS,
  type GuideChapterEntry,
  type GuideTopicEntry,
} from '../shared/sql-mastery-guide.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export const SQL_MASTERCLASS_COURSE_ID = 'sql-masterclass';
export const SQL_MASTERCLASS_SLUG = 'sql-programming-masterclass';

interface SeedSubtopic {
  suffix: string;
  title: string;
  explanation: string;
  codeTitle: string;
  code: string;
  caption: string;
  hints: string[];
}

interface SeedTopic {
  id: string;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  xpReward: number;
  theory: string[];
  codeExample: { title: string; code: string; caption: string };
  exercise: SubtopicExercise;
  subtopics: SeedSubtopic[];
}

interface SeedChapter {
  id: string;
  title: string;
  description: string;
  topics: SeedTopic[];
}

function stripLeadingSection(title: string): string {
  return title.replace(/^\d+(?:\.\d+)?\s+/, '').trim();
}

function buildSeedTopicFromGuide(entry: GuideTopicEntry, chapter: GuideChapterEntry): SeedTopic {
  const cleanTitle = stripLeadingSection(entry.title);
  const theory: string[] = [entry.summary, ...entry.notes];
  if (entry.environmentNote) {
    theory.push(`Environment note: ${entry.environmentNote}`);
  }
  theory.push(
    `Part of Chapter ${chapter.number} (${chapter.title}) in the SQL Mastery Guide. Run the query in the live SQL Code Lab, modify conditions, and predict the result set before pressing Run.`
  );

  const exercise: SubtopicExercise = {
    language: 'sql',
    prompt: `Run and experiment with "${cleanTitle}" on the pre-loaded Northwind SQL database from Chapter ${chapter.number}.`,
    instructions: [
      `Read the starter SQL carefully and click Run to inspect the live result table.`,
      `Modify a WHERE filter, ORDER BY clause, or projection to verify how ${cleanTitle} responds.`,
    ],
    starterCode: entry.code,
    solutionCode: entry.code,
    hint: entry.notes[0] || `Focus on the core SQL syntax and behavior shown in ${cleanTitle}.`,
    testDescription: `Executes cleanly on the SQLite engine and demonstrates ${cleanTitle}.`,
  };

  const conceptExplanation = [
    entry.summary,
    entry.notes[0] || '',
    entry.notes[1] || '',
  ]
    .filter(Boolean)
    .join(' ');

  const practiceExplanation = [
    entry.notes[entry.notes.length - 1] || entry.summary,
    entry.environmentNote
      ? `Note: ${entry.environmentNote}`
      : `Try modifying the filters or sorting in this ${cleanTitle} query and predict the returned rows before running.`,
  ].join(' ');

  const subtopics: SeedSubtopic[] = [
    {
      suffix: 's1',
      title: `${cleanTitle} — Concept & Rules`,
      explanation: conceptExplanation,
      codeTitle: entry.codeCaption || `${cleanTitle} Query`,
      code: entry.code,
      caption: entry.codeCaption || `Core SQL example for ${cleanTitle}.`,
      hints: entry.notes.slice(0, 2),
    },
    {
      suffix: 's2',
      title: `${cleanTitle} — Hands-On Practice`,
      explanation: practiceExplanation,
      codeTitle: `${cleanTitle} Interactive Practice`,
      code: entry.code,
      caption: `Modify and run this ${cleanTitle} query in the SQL Code Lab.`,
      hints: [
        entry.notes[0] || `Review the SQL clause order and rules for ${cleanTitle}.`,
        'Run the query first, then tweak one condition at a time and re-run.',
      ],
    },
  ];

  return {
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    difficulty: chapter.level,
    durationMinutes: 12,
    xpReward: 100,
    theory,
    codeExample: {
      title: entry.codeCaption || `${cleanTitle} — Working SQL Example`,
      code: entry.code,
      caption: entry.codeCaption || `Working SQL example for ${cleanTitle}.`,
    },
    exercise,
    subtopics,
  };
}

export const SQL_MASTERCLASS_CHAPTERS: SeedChapter[] = SQL_MASTERY_GUIDE_CHAPTERS.map((ch) => ({
  id: ch.id,
  title: ch.title,
  description: ch.description,
  topics: ch.topics.map((t) => buildSeedTopicFromGuide(t, ch)),
}));

export interface SqlImportResult {
  courseId: string;
  courseSlug: string;
  mode: ContentStatus;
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

export async function importSqlMasterclassCurriculum(params?: {
  mode?: ContentStatus;
  actorEmail?: string;
  triggerSync?: boolean;
}): Promise<SqlImportResult> {
  const mode: ContentStatus = params?.mode === 'draft' ? 'draft' : 'published';
  const actorEmail = params?.actorEmail || 'system-import@kestrel.edu';
  const triggerSync = params?.triggerSync ?? true;

  const db = await getDb();
  const now = new Date().toISOString();

  const created = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const updated = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const skipped = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const failed: string[] = [];

  const seenChapterIds = new Set<string>();
  const seenTopicIds = new Set<string>();
  for (const ch of SQL_MASTERCLASS_CHAPTERS) {
    if (seenChapterIds.has(ch.id)) {
      failed.push(`Duplicate chapter id: ${ch.id}`);
    }
    seenChapterIds.add(ch.id);
    for (const topic of ch.topics) {
      if (seenTopicIds.has(topic.id)) {
        failed.push(`Duplicate topic id: ${topic.id}`);
      }
      seenTopicIds.add(topic.id);
    }
  }
  if (failed.length > 0) {
    throw new Error(`SQL Masterclass validation failed: ${failed.join('; ')}`);
  }

  const existingCourse = queryOne<{ id: string; status: string }>(
    db,
    `SELECT id, status FROM courses WHERE id = ? OR slug = ?`,
    [SQL_MASTERCLASS_COURSE_ID, SQL_MASTERCLASS_SLUG]
  );

  if (!existingCourse) {
    executeSql(
      db,
      `INSERT INTO courses (
        id, slug, title, short_description, description, category, technology,
        difficulty, duration_hours, instructor_name, instructor_role, instructor_bio,
        enrollment_count, rating, is_featured, is_new, image, accent_color,
        status, sort_order, learning_outcomes_json, prerequisites_json, skills_json,
        faq_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        SQL_MASTERCLASS_COURSE_ID,
        SQL_MASTERCLASS_SLUG,
        'SQL Programming Masterclass',
        'Query and model relational databases using SELECT, filtering, joins, aggregations, subqueries, constraints, views, and indexes in a live SQL lab.',
        'Follow the exact 5-chapter SQL Mastery Guide end-to-end: SQL Basics, Functions/Pattern Matching/Joins, SQL Database (DDL, Constraints, Indexes, Views, SQL Injection & Prepared Statements), SQL Data Types & Quick Reference (MySQL, SQL Server, MS Access), and Putting It All Together—taught step by step by the AI Teacher with a live Northwind SQL Code Lab.',
        'SQL',
        'SQL',
        'Beginner',
        12,
        'Dr. Nadia Chen',
        'Principal Database Engineer',
        'Built analytics warehouses and taught relational modeling and SQL query tuning to over 160,000 analysts and engineers.',
        54900,
        4.9,
        1,
        1,
        '/src/assets/images/course_sql_analytics_1796972927778.jpg',
        '#B91C1C',
        mode,
        1,
        JSON.stringify([
          'Master all 5 chapters and 59 topics of the SQL Mastery Guide in exact structured order',
          'Write fluent SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE, and LIMIT queries',
          'Combine relational tables with INNER, LEFT, RIGHT, FULL, Self, and CROSS JOINs plus UNION and GROUP BY/HAVING',
          'Design safe schemas with DDL, constraints, indexes, views, and injection-proof prepared statements',
        ]),
        JSON.stringify(['No prior database experience required — starts from 1.1 SQL HOME and Intro']),
        JSON.stringify([
          'SQL Queries',
          'Joins & Subqueries',
          'Aggregates & GROUP BY',
          'DDL & Constraints',
          'Indexes & Views',
          'SQL Injection Safety',
        ]),
        JSON.stringify([
          {
            q: 'Does every chapter follow the SQL Mastery Guide PDF order?',
            a: 'Yes. All 5 chapters and 59 topics from 1.1 SQL HOME and Intro through 5.2 Study Plan are stored in exact order and connected directly to the AI Teacher and live SQL Code Lab.',
          },
          {
            q: 'Are the Northwind sample tables pre-loaded in the SQL Code Lab?',
            a: 'Yes — Customers, Orders, Products, Categories, OrderDetails, Employees, Suppliers, and Shippers are ready to query immediately.',
          },
        ]),
        now,
        now,
      ]
    );
    created.courses += 1;
  } else {
    executeSql(
      db,
      `UPDATE courses
       SET sort_order = 1,
           duration_hours = 12,
           short_description = ?,
           updated_at = ?
       WHERE id = ?`,
      [
        'Query and model relational databases using SELECT, filtering, joins, aggregations, subqueries, constraints, views, and indexes in a live SQL lab.',
        now,
        SQL_MASTERCLASS_COURSE_ID,
      ]
    );
    skipped.courses += 1;
  }

  const newlyPublishedTopicIds: string[] = [];

  db.run('BEGIN TRANSACTION');
  try {
    for (let chIdx = 0; chIdx < SQL_MASTERCLASS_CHAPTERS.length; chIdx++) {
      const ch = SQL_MASTERCLASS_CHAPTERS[chIdx];
      const existingChapter = queryOne<{ id: string }>(
        db,
        `SELECT id FROM chapters WHERE id = ?`,
        [ch.id]
      );

      if (!existingChapter) {
        executeSql(
          db,
          `INSERT INTO chapters (id, course_id, title, description, sort_order, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [ch.id, SQL_MASTERCLASS_COURSE_ID, ch.title, ch.description, chIdx, mode, now, now]
        );
        created.chapters += 1;
      } else {
        skipped.chapters += 1;
      }

      for (let tIdx = 0; tIdx < ch.topics.length; tIdx++) {
        const topic = ch.topics[tIdx];
        const existingTopic = queryOne<{ id: string }>(
          db,
          `SELECT id FROM topics WHERE id = ?`,
          [topic.id]
        );

        if (!existingTopic) {
          const revId = generateId('rev');
          const objectives = [
            `Understand the core concepts and rules of ${topic.title}`,
            `Run and modify working SQL queries for ${topic.title}`,
            `Avoid common mistakes when applying ${topic.title} in real relational databases`,
          ];
          const prereqs =
            chIdx === 0 && tIdx === 0
              ? ['No prior SQL experience needed']
              : [
                  tIdx > 0
                    ? ch.topics[tIdx - 1].title
                    : SQL_MASTERCLASS_CHAPTERS[chIdx - 1].title,
                ];
          const realWorldApps = [
            'Applied across analytics reporting, backend databases, data warehouses, and transactional applications.',
            'Directly backed by the official SQL Mastery Guide curriculum and live SQLite Code Lab.',
          ];
          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: topic.title },
            ...topic.theory.map((text) => ({ type: 'paragraph' as const, text })),
            {
              type: 'code',
              language: 'sql',
              code: topic.codeExample.code,
              caption: topic.codeExample.caption,
            },
          ];
          const codeExampleObj: SubtopicCodeExample = {
            language: 'sql',
            title: topic.codeExample.title,
            code: topic.codeExample.code,
            caption: topic.codeExample.caption,
          };

          const isPublished = mode === 'published';

          executeSql(
            db,
            `INSERT INTO topics (
              id, course_id, chapter_id, slug, title, summary, description, difficulty,
              duration_minutes, xp_reward, sort_order, status, learning_objectives_json,
              prerequisites_json, important_concepts_json, real_world_apps_json,
              content_blocks_json, code_example_json, exercise_json, quiz_json,
              current_revision_id, current_revision_number, synced_revision_id,
              synced_revision_number, sync_status, last_synced_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, ?, ?, ?, ?)`,
            [
              topic.id,
              SQL_MASTERCLASS_COURSE_ID,
              ch.id,
              topic.id,
              topic.title,
              topic.summary,
              topic.theory.join('\n\n'),
              topic.difficulty,
              topic.durationMinutes,
              topic.xpReward,
              tIdx,
              mode,
              JSON.stringify(objectives),
              JSON.stringify(prereqs),
              JSON.stringify(topic.theory.slice(0, 3)),
              JSON.stringify(realWorldApps),
              JSON.stringify(contentBlocks),
              JSON.stringify(codeExampleObj),
              JSON.stringify(topic.exercise),
              revId,
              isPublished ? revId : null,
              isPublished ? 1 : 0,
              isPublished ? 'synced' : 'draft',
              isPublished ? now : null,
              now,
              now,
            ]
          );

          executeSql(
            db,
            `INSERT INTO curriculum_revisions (id, topic_id, revision_number, snapshot_json, status, created_by, created_at)
             VALUES (?, ?, 1, ?, 'active', ?, ?)`,
            [
              revId,
              topic.id,
              JSON.stringify({
                title: topic.title,
                summary: topic.summary,
                description: topic.theory.join('\n\n'),
                status: mode,
              }),
              actorEmail,
              now,
            ]
          );

          executeSql(
            db,
            `INSERT INTO learning_content (id, topic_id, subtopic_id, revision_id, content_blocks_json, markdown_body, created_at)
             VALUES (?, ?, NULL, ?, ?, ?, ?)`,
            [
              generateId('lc'),
              topic.id,
              revId,
              JSON.stringify(contentBlocks),
              topic.theory.join('\n\n'),
              now,
            ]
          );

          executeSql(
            db,
            `INSERT INTO code_examples (id, topic_id, subtopic_id, language, title, code, caption, sort_order)
             VALUES (?, ?, NULL, 'sql', ?, ?, ?, 0)`,
            [
              generateId('ce'),
              topic.id,
              topic.codeExample.title,
              topic.codeExample.code,
              topic.codeExample.caption,
            ]
          );

          executeSql(
            db,
            `INSERT INTO exercises (
              id, topic_id, subtopic_id, language, prompt, instructions_json,
              starter_code, solution_code, hints_json, sql_setup,
              expected_output_json, expected_sql_json, test_description, difficulty
            ) VALUES (?, ?, NULL, 'sql', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
            [
              generateId('ex'),
              topic.id,
              topic.exercise.prompt,
              JSON.stringify(topic.exercise.instructions),
              topic.exercise.starterCode,
              topic.exercise.solutionCode,
              JSON.stringify([topic.exercise.hint]),
              JSON.stringify([]),
              topic.exercise.testDescription,
              topic.difficulty,
            ]
          );

          if (isPublished) {
            const chunkId = generateId('chk');
            const chunkText = [
              `Course: SQL Programming Masterclass`,
              `Chapter: ${ch.title}`,
              `Topic: ${topic.title}`,
              `Summary: ${topic.summary}`,
              ...topic.theory,
              `Working SQL Example:\n${topic.codeExample.code}`,
            ].join('\n\n');
            const vector = computeLocalDeterministicVector(chunkText);

            executeSql(
              db,
              `INSERT INTO knowledge_chunks (
                id, course_id, chapter_id, topic_id, subtopic_id, revision_id,
                chunk_index, chunk_type, content, metadata_json, is_active, created_at
              ) VALUES (?, ?, ?, ?, NULL, ?, 0, 'topic_overview', ?, ?, 1, ?)`,
              [
                chunkId,
                SQL_MASTERCLASS_COURSE_ID,
                ch.id,
                topic.id,
                revId,
                chunkText,
                JSON.stringify({
                  source: 'sql_mastery_guide_pdf',
                  courseTitle: 'SQL Programming Masterclass',
                  chapterTitle: ch.title,
                  topicTitle: topic.title,
                  chapterIndex: chIdx,
                  topicIndex: tIdx,
                  revisionNumber: 1,
                }),
                now,
              ]
            );
            executeSql(
              db,
              `INSERT INTO content_embeddings (id, chunk_id, model, dimensions, vector_json, created_at)
               VALUES (?, ?, 'local-hybrid-embed-128', ?, ?, ?)`,
              [generateId('emb'), chunkId, vector.length, JSON.stringify(vector), now]
            );
            newlyPublishedTopicIds.push(topic.id);
          }

          created.topics += 1;
        } else {
          skipped.topics += 1;
        }

        // Subtopics
        for (let sIdx = 0; sIdx < topic.subtopics.length; sIdx++) {
          const sub = topic.subtopics[sIdx];
          const subId = `${topic.id}-${sub.suffix}`;
          const existingSub = queryOne<{ id: string }>(
            db,
            `SELECT id FROM subtopics WHERE id = ?`,
            [subId]
          );
          if (!existingSub) {
            const subBlocks: ContentBlock[] = [
              { type: 'heading', text: sub.title },
              { type: 'paragraph', text: sub.explanation },
              { type: 'code', language: 'sql', code: sub.code, caption: sub.caption },
            ];
            const subCodeExamples: SubtopicCodeExample[] = [
              {
                language: 'sql',
                title: sub.codeTitle,
                code: sub.code,
                caption: sub.caption,
              },
            ];
            executeSql(
              db,
              `INSERT INTO subtopics (
                id, topic_id, title, explanation, sort_order, content_blocks_json,
                code_examples_json, exercise_json, hints_json, solution, references_json,
                created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`,
              [
                subId,
                topic.id,
                sub.title,
                sub.explanation,
                sIdx,
                JSON.stringify(subBlocks),
                JSON.stringify(subCodeExamples),
                sIdx === 1 ? JSON.stringify(topic.exercise) : null,
                JSON.stringify(sub.hints),
                sIdx === 1 ? topic.exercise.solutionCode : '',
                now,
                now,
              ]
            );
            created.subtopics += 1;
          } else {
            skipped.subtopics += 1;
          }
        }
      }
    }
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  persistDatabase();

  const dbChapters = queryAll<{ id: string }>(
    db,
    `SELECT id FROM chapters WHERE course_id = ? AND status != 'deleted'`,
    [SQL_MASTERCLASS_COURSE_ID]
  );
  const dbTopics = queryAll<{ id: string; exercise_json: string | null }>(
    db,
    `SELECT id, exercise_json FROM topics WHERE course_id = ? AND status != 'deleted'`,
    [SQL_MASTERCLASS_COURSE_ID]
  );
  const dbSubtopics = queryAll<{ id: string }>(
    db,
    `SELECT s.id FROM subtopics s JOIN topics t ON t.id = s.topic_id WHERE t.course_id = ?`,
    [SQL_MASTERCLASS_COURSE_ID]
  );

  if (triggerSync && newlyPublishedTopicIds.length > 0) {
    scheduleBackgroundSync(500);
  }

  return {
    courseId: SQL_MASTERCLASS_COURSE_ID,
    courseSlug: SQL_MASTERCLASS_SLUG,
    mode,
    created,
    updated,
    skipped,
    failed,
    validation: {
      chaptersCount: dbChapters.length,
      topicsCount: dbTopics.length,
      subtopicsCount: dbSubtopics.length,
      exercisesCount: dbTopics.filter((t) => Boolean(t.exercise_json)).length,
      allLinksValid:
        failed.length === 0 &&
        dbChapters.length >= 5 &&
        dbTopics.length >= 59 &&
        dbSubtopics.length >= 118,
    },
  };
}
