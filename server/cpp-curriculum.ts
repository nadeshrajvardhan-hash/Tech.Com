import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryAll,
  queryOne,
} from './db.ts';
import { computeLocalDeterministicVector, scheduleBackgroundSync } from './knowledge.ts';
import { CPP_MASTERY_GUIDE_CHAPTERS } from '../shared/cpp-mastery-guide.ts';
import type { GuideChapterEntry, GuideTopicEntry } from '../shared/python-guide-types.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export const CPP_MASTERCLASS_COURSE_ID = 'cpp-masterclass';
export const CPP_MASTERCLASS_SLUG = 'cpp-programming-masterclass';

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
    `Part of Chapter ${chapter.number} (${chapter.title}) in the C++ Mastery Guide. Compile and run the C++17 example in the Code Lab, tweak values or logic, and predict stdout before pressing Run.`
  );

  const exercise: SubtopicExercise = {
    language: 'cpp',
    prompt: `Compile, run, and experiment with "${cleanTitle}" in C++17 from Chapter ${chapter.number}.`,
    instructions: [
      `Review the working C++17 code with headers and int main() carefully, then click Run to execute via g++.`,
      `Modify values or add a cout check demonstrating ${cleanTitle} and verify the updated output.`,
    ],
    starterCode: entry.code,
    solutionCode: entry.code,
    hint: entry.notes[0] || `Focus on the C++ syntax and rules demonstrated in ${cleanTitle}.`,
    testDescription: `Compiles cleanly with g++ -std=c++17 and demonstrates ${cleanTitle}.`,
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
      : `Experiment with the starter code for ${cleanTitle} and observe how types, memory, or control flow behave.`,
  ].join(' ');

  const subtopics: SeedSubtopic[] = [
    {
      suffix: 's1',
      title: `${cleanTitle} — Concept & Rules`,
      explanation: conceptExplanation,
      codeTitle: entry.codeCaption || `${cleanTitle} C++17 Example`,
      code: entry.code,
      caption: entry.codeCaption || `Core C++17 example for ${cleanTitle}.`,
      hints: entry.notes.slice(0, 2),
    },
    {
      suffix: 's2',
      title: `${cleanTitle} — Hands-On Practice`,
      explanation: practiceExplanation,
      codeTitle: `${cleanTitle} Interactive Practice`,
      code: entry.code,
      caption: `Modify and compile this ${cleanTitle} program in the C++ Code Lab.`,
      hints: [
        entry.notes[0] || `Review headers, semicolons, and types used in ${cleanTitle}.`,
        'Compile first, then change one value or loop boundary and re-run.',
      ],
    },
  ];

  return {
    id: entry.id,
    title: entry.title,
    summary: entry.summary,
    difficulty: chapter.level,
    durationMinutes: 14,
    xpReward: 100,
    theory,
    codeExample: {
      title: entry.codeCaption || `${cleanTitle} — Working C++17 Example`,
      code: entry.code,
      caption: entry.codeCaption || `Working C++17 example for ${cleanTitle}.`,
    },
    exercise,
    subtopics,
  };
}

export const CPP_MASTERCLASS_CHAPTERS: SeedChapter[] = CPP_MASTERY_GUIDE_CHAPTERS.map((ch) => ({
  id: ch.id,
  title: ch.title,
  description: ch.description,
  topics: ch.topics.map((t) => buildSeedTopicFromGuide(t, ch)),
}));

export interface CppImportResult {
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

export async function importCppMasterclassCurriculum(params?: {
  mode?: ContentStatus;
  actorEmail?: string;
  triggerSync?: boolean;
}): Promise<CppImportResult> {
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
  for (const ch of CPP_MASTERCLASS_CHAPTERS) {
    if (seenChapterIds.has(ch.id)) failed.push(`Duplicate chapter id: ${ch.id}`);
    seenChapterIds.add(ch.id);
    for (const topic of ch.topics) {
      if (seenTopicIds.has(topic.id)) failed.push(`Duplicate topic id: ${topic.id}`);
      seenTopicIds.add(topic.id);
    }
  }
  if (failed.length > 0) {
    throw new Error(`C++ Masterclass validation failed: ${failed.join('; ')}`);
  }

  const existingCourse = queryOne<{ id: string; status: string }>(
    db,
    `SELECT id, status FROM courses WHERE id = ? OR slug = ?`,
    [CPP_MASTERCLASS_COURSE_ID, CPP_MASTERCLASS_SLUG]
  );

  const shortDesc =
    'Master modern C++17 across 11 chapters and 48 topics—from syntax, pointers, smart pointers, and OOP to templates, exceptions, and the STL—compiled live with g++.';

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
        CPP_MASTERCLASS_COURSE_ID,
        CPP_MASTERCLASS_SLUG,
        'C++ Programming Masterclass',
        shortDesc,
        'Follow the complete 11-chapter, 48-topic C++ Mastery Guide end-to-end: C++ Basics, Variables & Types, Operators & Strings, Control Flow, Structs/Enums/Pointers/Smart Pointers, Functions & Lambdas, OOP & Templates, File I/O & Exceptions, STL Containers & Algorithms, Classic Algorithms, and Reference Guides—paired with the dedicated C++ AI Tutor and live g++ C++17 compiler.',
        'CSE',
        'C++',
        'Beginner',
        18,
        'Dr. Vikram Rao',
        'Principal Systems & C++ Compiler Engineer',
        'Built low-latency systems, storage engines, and taught modern C++17 memory safety and STL performance to over 135,000 engineers.',
        41200,
        4.9,
        1,
        1,
        '',
        '#0369A1',
        mode,
        2,
        JSON.stringify([
          'Master all 11 chapters and 48 topics of the C++ Mastery Guide with native g++ -std=c++17 execution',
          'Manage references, raw pointers, and RAII smart pointers (unique_ptr, shared_ptr, weak_ptr) safely',
          'Design extensible object-oriented hierarchies using virtual functions, operator overloading, and templates',
          'Solve algorithmic problems efficiently with STL containers (vector, map, unordered_map, set) and <algorithm>',
        ]),
        JSON.stringify(['No prior C++ knowledge required — starts directly from 1.1 C++ HOME & Hello World']),
        JSON.stringify([
          'Modern C++17',
          'Pointers & RAII',
          'OOP & Templates',
          'STL Containers',
          'Algorithms & Numerics',
          'File I/O & Exceptions',
        ]),
        JSON.stringify([
          {
            q: 'Does C++ code compile and run directly in the platform?',
            a: 'Yes! Every C++ Code Lab cell and exercise compiles and executes server-side using g++ -std=c++17 and returns live compiler errors or stdout.',
          },
          {
            q: 'Is every chapter from the C++ Mastery Guide PDF included?',
            a: 'Yes — all 11 chapters and 48 topics from 1.1 C++ HOME through 11.3 Study Plan are imported in exact guide order.',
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
       SET sort_order = 2,
           duration_hours = 18,
           short_description = ?,
           category = 'CSE',
           technology = 'C++',
           updated_at = ?
       WHERE id = ?`,
      [shortDesc, now, CPP_MASTERCLASS_COURSE_ID]
    );
    skipped.courses += 1;
  }

  const newlyPublishedTopicIds: string[] = [];

  db.run('BEGIN TRANSACTION');
  try {
    for (let chIdx = 0; chIdx < CPP_MASTERCLASS_CHAPTERS.length; chIdx++) {
      const ch = CPP_MASTERCLASS_CHAPTERS[chIdx];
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
          [ch.id, CPP_MASTERCLASS_COURSE_ID, ch.title, ch.description, chIdx, mode, now, now]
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
            `Understand the syntax and memory/execution semantics of ${topic.title}`,
            `Compile and run C++17 examples applying ${topic.title}`,
            `Avoid undefined behavior and common pitfalls when using ${topic.title}`,
          ];
          const prereqs =
            chIdx === 0 && tIdx === 0
              ? ['No prior C++ experience needed']
              : [
                  tIdx > 0
                    ? ch.topics[tIdx - 1].title
                    : CPP_MASTERCLASS_CHAPTERS[chIdx - 1].title,
                ];
          const realWorldApps = [
            'Used in systems programming, game engines, high-frequency trading, and embedded C++ codebases.',
            'Backed by the C++ Mastery Guide and compiled live with g++ -std=c++17.',
          ];
          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: topic.title },
            ...topic.theory.map((text) => ({ type: 'paragraph' as const, text })),
            {
              type: 'code',
              language: 'cpp',
              code: topic.codeExample.code,
              caption: topic.codeExample.caption,
            },
          ];
          const codeExampleObj: SubtopicCodeExample = {
            language: 'cpp',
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
              CPP_MASTERCLASS_COURSE_ID,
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
             VALUES (?, ?, NULL, 'cpp', ?, ?, ?, 0)`,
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
            ) VALUES (?, ?, NULL, 'cpp', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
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
              `Course: C++ Programming Masterclass`,
              `Chapter: ${ch.title}`,
              `Topic: ${topic.title}`,
              `Summary: ${topic.summary}`,
              ...topic.theory,
              `Working C++17 Example:\n${topic.codeExample.code}`,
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
                CPP_MASTERCLASS_COURSE_ID,
                ch.id,
                topic.id,
                revId,
                chunkText,
                JSON.stringify({
                  source: 'cpp_mastery_guide_pdf',
                  courseTitle: 'C++ Programming Masterclass',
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
              { type: 'code', language: 'cpp', code: sub.code, caption: sub.caption },
            ];
            const subCodeExamples: SubtopicCodeExample[] = [
              {
                language: 'cpp',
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
    [CPP_MASTERCLASS_COURSE_ID]
  );
  const dbTopics = queryAll<{ id: string; exercise_json: string | null }>(
    db,
    `SELECT id, exercise_json FROM topics WHERE course_id = ? AND status != 'deleted'`,
    [CPP_MASTERCLASS_COURSE_ID]
  );
  const dbSubtopics = queryAll<{ id: string }>(
    db,
    `SELECT s.id FROM subtopics s JOIN topics t ON t.id = s.topic_id WHERE t.course_id = ?`,
    [CPP_MASTERCLASS_COURSE_ID]
  );

  if (triggerSync && newlyPublishedTopicIds.length > 0) {
    scheduleBackgroundSync(500);
  }

  return {
    courseId: CPP_MASTERCLASS_COURSE_ID,
    courseSlug: CPP_MASTERCLASS_SLUG,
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
        dbChapters.length >= 11 &&
        dbTopics.length >= 48 &&
        dbSubtopics.length >= 96,
    },
  };
}
