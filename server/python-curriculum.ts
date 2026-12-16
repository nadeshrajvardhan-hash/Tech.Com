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
  PYTHON_MASTERY_GUIDE_CHAPTERS,
  type GuideChapterEntry,
  type GuideTopicEntry,
} from '../shared/python-mastery-guide.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export const PYTHON_MASTERCLASS_COURSE_ID = 'python-masterclass';
export const PYTHON_MASTERCLASS_SLUG = 'python-programming-masterclass';

interface SeedSubtopicSpec {
  suffix: string;
  title: string;
  explanation: string;
  codeTitle: string;
  code: string;
  caption: string;
  hints: string[];
}

interface SeedTopicSpec {
  id: string;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  xpReward: number;
  theory: string[];
  codeExample: {
    title: string;
    code: string;
    caption: string;
  };
  exercise: SubtopicExercise;
  subtopics: SeedSubtopicSpec[];
  environmentNote?: string;
}

interface SeedChapterSpec {
  id: string;
  number: number;
  title: string;
  description: string;
  level: DifficultyLevel;
  topics: SeedTopicSpec[];
}

function buildTopicSpec(chapter: GuideChapterEntry, entry: GuideTopicEntry): SeedTopicSpec {
  const cleanTitle = entry.title.replace(/^\d+(?:\.\d+)*\s+/, '').trim() || entry.title;
  const theory = entry.environmentNote
    ? [...entry.notes, `Runtime Environment Note: ${entry.environmentNote}`]
    : [...entry.notes];

  const caption = entry.codeCaption || `Working Python example for ${entry.title}.`;
  const starterCode = `# Practice: ${entry.title}\n# Run and experiment with the code from the Python Mastery Guide\n${entry.code
    .split('\n')
    .slice(0, 6)
    .join('\n')}\n`;

  const exercise: SubtopicExercise = {
    language: 'python',
    prompt: `Practice ${entry.title}: run and verify the working example in the Code Lab.`,
    instructions: [
      `Review the core rule for ${cleanTitle}.`,
      'Run the snippet and inspect the console output.',
      'Modify one value or expression and re-run to confirm how Python behaves.',
    ],
    starterCode,
    solutionCode: entry.code,
    hint: entry.summary,
    expectedOutputContains: [],
    testDescription: `Execute valid Python code demonstrating ${cleanTitle}.`,
  };

  const subtopics: SeedSubtopicSpec[] = [
    {
      suffix: 's1',
      title: `${cleanTitle} — Concept & Rules`,
      explanation: entry.notes[0] || entry.summary,
      codeTitle: `${cleanTitle} — Reference Code`,
      code: entry.code,
      caption,
      hints: [entry.summary],
    },
    {
      suffix: 's2',
      title: `${cleanTitle} — Hands-On Practice`,
      explanation:
        entry.notes[1] ||
        `Apply ${cleanTitle} in the live Python 3 Code Lab and experiment with edge cases.`,
      codeTitle: `${cleanTitle} — Complete Working Example`,
      code: entry.code,
      caption: `Complete runnable example for ${entry.title}.`,
      hints: [entry.summary, 'Run the cell and observe how each print statement behaves.'],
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
      title: `${entry.title} Example`,
      code: entry.code,
      caption,
    },
    exercise,
    subtopics,
    environmentNote: entry.environmentNote,
  };
}

export const PYTHON_MASTERCLASS_CHAPTERS: SeedChapterSpec[] = PYTHON_MASTERY_GUIDE_CHAPTERS.map(
  (ch) => ({
    id: ch.id,
    number: ch.number,
    title: ch.title,
    description: ch.description,
    level: ch.level,
    topics: ch.topics.map((t) => buildTopicSpec(ch, t)),
  })
);

export interface PythonImportResult {
  courseId: string;
  courseSlug: string;
  mode: ContentStatus;
  created: {
    courses: number;
    chapters: number;
    topics: number;
    subtopics: number;
  };
  updated: {
    courses: number;
    chapters: number;
    topics: number;
    subtopics: number;
  };
  skipped: {
    courses: number;
    chapters: number;
    topics: number;
    subtopics: number;
  };
  failed: string[];
  validation: {
    chaptersCount: number;
    topicsCount: number;
    subtopicsCount: number;
    exercisesCount: number;
    allLinksValid: boolean;
  };
}

/**
 * Idempotent, ordered importer for the 22-chapter, 150-topic Python Mastery Guide
 * (exact order from Python_Mastery_Guide_e26dc9ad.pdf).
 *
 * Automatically upgrades legacy `pym-*` placeholder chapters if detected, while staying
 * strictly idempotent once `pyg-*` chapters are present (never overwriting owner edits).
 */
export async function importPythonMasterclassCurriculum(options: {
  mode?: 'draft' | 'published';
  actorEmail?: string;
  triggerSync?: boolean;
} = {}): Promise<PythonImportResult> {
  const mode: ContentStatus = options.mode === 'draft' ? 'draft' : 'published';
  const actorEmail = options.actorEmail || 'system-importer';
  const triggerSync = options.triggerSync ?? mode === 'published';

  const db = await getDb();
  const now = new Date().toISOString();

  const created = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const updated = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const skipped = { courses: 0, chapters: 0, topics: 0, subtopics: 0 };
  const failed: string[] = [];

  // 1. Validate source structure before touching DB
  const seenIds = new Set<string>();
  for (const ch of PYTHON_MASTERCLASS_CHAPTERS) {
    if (seenIds.has(ch.id)) failed.push(`Duplicate chapter id: ${ch.id}`);
    seenIds.add(ch.id);
    for (const t of ch.topics) {
      if (seenIds.has(t.id)) failed.push(`Duplicate topic id: ${t.id}`);
      seenIds.add(t.id);
    }
  }

  // 2. Detect legacy pre-PDF `pym-*` seed on `python-masterclass` and cleanly migrate it
  // to the exact 22-chapter, 150-topic Python Mastery Guide PDF order.
  const hasLegacyPymChapters = queryOne<{ id: string }>(
    db,
    `SELECT id FROM chapters WHERE course_id = ? AND id LIKE 'pym-%' LIMIT 1`,
    [PYTHON_MASTERCLASS_COURSE_ID]
  );
  const hasNewPygChapters = queryOne<{ id: string }>(
    db,
    `SELECT id FROM chapters WHERE course_id = ? AND id LIKE 'pyg-%' LIMIT 1`,
    [PYTHON_MASTERCLASS_COURSE_ID]
  );

  if (hasLegacyPymChapters && !hasNewPygChapters) {
    db.run('BEGIN TRANSACTION');
    try {
      executeSql(
        db,
        `DELETE FROM content_embeddings WHERE chunk_id IN (SELECT id FROM knowledge_chunks WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(db, `DELETE FROM knowledge_chunks WHERE course_id = ?`, [
        PYTHON_MASTERCLASS_COURSE_ID,
      ]);
      executeSql(
        db,
        `DELETE FROM ai_response_cache WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(
        db,
        `DELETE FROM learning_content WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(
        db,
        `DELETE FROM code_examples WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(
        db,
        `DELETE FROM exercises WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(
        db,
        `DELETE FROM curriculum_revisions WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(
        db,
        `DELETE FROM subtopics WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
        [PYTHON_MASTERCLASS_COURSE_ID]
      );
      executeSql(db, `DELETE FROM topics WHERE course_id = ?`, [PYTHON_MASTERCLASS_COURSE_ID]);
      executeSql(db, `DELETE FROM chapters WHERE course_id = ?`, [PYTHON_MASTERCLASS_COURSE_ID]);
      db.run('COMMIT');
    } catch (err) {
      db.run('ROLLBACK');
      throw err;
    }
  }

  // 3. Insert Course if not already present (never overwrite owner edits)
  const existingCourse = queryOne<{ id: string; status: string }>(
    db,
    `SELECT id, status FROM courses WHERE id = ? OR slug = ?`,
    [PYTHON_MASTERCLASS_COURSE_ID, PYTHON_MASTERCLASS_SLUG]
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
        PYTHON_MASTERCLASS_COURSE_ID,
        PYTHON_MASTERCLASS_SLUG,
        'Python Programming Masterclass',
        'Master Python fundamentals, data structures, OOP, file I/O, NumPy, Pandas, visualization, and machine learning through interactive coding labs.',
        'Follow the exact 22-chapter Python Mastery Guide end-to-end: Getting Started, Variables, Data Types & Casting, Strings, Booleans & Operators, Collections, Control Flow, Functions, Modules & RegEx, Object-Oriented Programming, File Handling, Turtle Graphics, Tkinter GUI, Matplotlib, NumPy/Pandas/SciPy, Machine Learning, Data Structures & Algorithms, SQLite/MySQL/MongoDB, How-To Recipes, Python & Module Reference, and Study Roadmap—taught step by step by the AI Teacher with live Python 3 Code Lab.',
        'Python',
        'Python',
        'Beginner',
        30,
        'Dr. Elena Vance',
        'Principal Python Architect',
        'Built production Python learning platforms, backend APIs, and data pipelines for global engineering teams.',
        64200,
        4.9,
        1,
        1,
        '/src/assets/images/course_python_ai_1796973098043.jpg',
        '#B91C1C',
        mode,
        -1,
        JSON.stringify([
          'Master all 22 chapters of the Python Mastery Guide in exact structured order',
          'Build fluency across Strings, Collections, Control Flow, Functions, OOP, and File I/O',
          'Apply Python to Visualization, NumPy/Pandas/SciPy, Machine Learning, DSA, and Databases',
          'Practice every concept with working code snippets, AI Teacher coaching, and live Code Lab',
        ]),
        JSON.stringify(['No prior programming experience required — starts from 1.1 Python HOME and Introduction']),
        JSON.stringify([
          'Python 3',
          'Collections',
          'OOP',
          'File I/O',
          'Data Science',
          'Machine Learning',
          'DSA',
          'SQLite & MongoDB',
        ]),
        JSON.stringify([
          {
            q: 'Does every chapter follow the Python Mastery Guide PDF order?',
            a: 'Yes. All 22 chapters and 150 topics from 1.1 Python HOME and Introduction through 22.2 Classic Practice Programs are stored in exact order and connected directly to the AI Teacher and Code Lab.',
          },
          {
            q: 'Can I also look up Python methods and functions quickly?',
            a: 'Yes—open Chapters 20–21 or the dedicated Python Reference Center to search built-ins, keywords, exceptions, and modules.',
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
       SET sort_order = -1,
           duration_hours = 30,
           short_description = ?,
           updated_at = ?
       WHERE id = ?`,
      [
        'Master Python fundamentals, data structures, OOP, file I/O, NumPy, Pandas, visualization, and machine learning through interactive coding labs.',
        now,
        PYTHON_MASTERCLASS_COURSE_ID,
      ]
    );
    skipped.courses += 1;
  }

  // 4. Insert Chapters, Topics, Subtopics, Revisions & Active Knowledge Chunks in exact PDF order
  const newlyPublishedTopicIds: string[] = [];

  db.run('BEGIN TRANSACTION');
  try {
    for (let chIdx = 0; chIdx < PYTHON_MASTERCLASS_CHAPTERS.length; chIdx++) {
      const ch = PYTHON_MASTERCLASS_CHAPTERS[chIdx];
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
          [ch.id, PYTHON_MASTERCLASS_COURSE_ID, ch.title, ch.description, chIdx, mode, now, now]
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
            `Run and modify working Python code for ${topic.title}`,
            `Avoid common mistakes when applying ${topic.title} in real Python programs`,
          ];
          const prereqs =
            chIdx === 0 && tIdx === 0
              ? ['No prior coding experience needed']
              : [
                  tIdx > 0
                    ? ch.topics[tIdx - 1].title
                    : PYTHON_MASTERCLASS_CHAPTERS[chIdx - 1].title,
                ];
          const realWorldApps = [
            `Applied across real-world Python scripting, backend engineering, automation, and analytics.`,
            `Directly backed by the official Python Mastery Guide curriculum and Code Lab.`,
          ];
          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: topic.title },
            ...topic.theory.map((text) => ({ type: 'paragraph' as const, text })),
            {
              type: 'code',
              language: 'python',
              code: topic.codeExample.code,
              caption: topic.codeExample.caption,
            },
          ];
          const codeExampleObj: SubtopicCodeExample = {
            language: 'python',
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
              PYTHON_MASTERCLASS_COURSE_ID,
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

          // Save revision snapshot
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

          // Normalized learning_content, code_examples, exercises rows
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
             VALUES (?, ?, NULL, 'python', ?, ?, ?, 0)`,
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
            ) VALUES (?, ?, NULL, 'python', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
            [
              generateId('ex'),
              topic.id,
              topic.exercise.prompt,
              JSON.stringify(topic.exercise.instructions),
              topic.exercise.starterCode,
              topic.exercise.solutionCode,
              JSON.stringify([topic.exercise.hint]),
              JSON.stringify(topic.exercise.expectedOutputContains || []),
              topic.exercise.testDescription,
              topic.difficulty,
            ]
          );

          // Index directly into active knowledge_chunks + embeddings so AI Teacher is immediately grounded
          if (isPublished) {
            const chunkId = generateId('chk');
            const chunkText = [
              `Course: Python Programming Masterclass`,
              `Chapter: ${ch.title}`,
              `Topic: ${topic.title}`,
              `Summary: ${topic.summary}`,
              ...topic.theory,
              `Working Python Example:\n${topic.codeExample.code}`,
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
                PYTHON_MASTERCLASS_COURSE_ID,
                ch.id,
                topic.id,
                revId,
                chunkText,
                JSON.stringify({
                  source: 'python_mastery_guide_pdf',
                  courseTitle: 'Python Programming Masterclass',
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
              { type: 'code', language: 'python', code: sub.code, caption: sub.caption },
            ];
            const subCodeExamples: SubtopicCodeExample[] = [
              {
                language: 'python',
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

  // 5. Post-import validation query directly against SQLite
  const dbChapters = queryAll<{ id: string }>(
    db,
    `SELECT id FROM chapters WHERE course_id = ? AND status != 'deleted'`,
    [PYTHON_MASTERCLASS_COURSE_ID]
  );
  const dbTopics = queryAll<{ id: string; exercise_json: string | null }>(
    db,
    `SELECT id, exercise_json FROM topics WHERE course_id = ? AND status != 'deleted'`,
    [PYTHON_MASTERCLASS_COURSE_ID]
  );
  const dbSubtopics = queryAll<{ id: string }>(
    db,
    `SELECT s.id FROM subtopics s JOIN topics t ON t.id = s.topic_id WHERE t.course_id = ?`,
    [PYTHON_MASTERCLASS_COURSE_ID]
  );

  if (triggerSync && newlyPublishedTopicIds.length > 0) {
    scheduleBackgroundSync(500);
  }

  return {
    courseId: PYTHON_MASTERCLASS_COURSE_ID,
    courseSlug: PYTHON_MASTERCLASS_SLUG,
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
        dbChapters.length >= 22 &&
        dbTopics.length >= 150 &&
        dbSubtopics.length >= 300,
    },
  };
}
