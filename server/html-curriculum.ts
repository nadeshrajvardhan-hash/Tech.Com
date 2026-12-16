import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryAll,
  queryOne,
} from './db.ts';
import { computeLocalDeterministicVector, scheduleBackgroundSync } from './knowledge.ts';
import { HTML_MASTERY_GUIDE_CHAPTERS } from '../shared/html-mastery-guide.ts';
import type { GuideChapterEntry, GuideTopicEntry } from '../shared/python-guide-types.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export const HTML_MASTERCLASS_COURSE_ID = 'html-masterclass';
export const HTML_MASTERCLASS_SLUG = 'html-mastery-course';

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
    `Part of Chapter ${chapter.number} (${chapter.title}) in the HTML Mastery Guide. Run the markup inside the Live HTML Preview lab, modify tags or attributes, and observe DOM updates instantly.`
  );

  const exercise: SubtopicExercise = {
    language: 'html',
    prompt: `Build and preview "${cleanTitle}" using semantic HTML5 from Chapter ${chapter.number}.`,
    instructions: [
      `Inspect the starter HTML5 snippet and click Run to render the live HTML preview.`,
      `Add or customize a tag, attribute, or ARIA label related to ${cleanTitle} and verify the updated output.`,
    ],
    starterCode: entry.code,
    solutionCode: entry.code,
    hint: entry.notes[0] || `Review tag hierarchy and semantic attributes for ${cleanTitle}.`,
    testDescription: `Renders valid HTML5 output demonstrating ${cleanTitle}.`,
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
      : `Edit elements or attributes in this ${cleanTitle} document and re-run to inspect the live browser rendering.`,
  ].join(' ');

  const subtopics: SeedSubtopic[] = [
    {
      suffix: 's1',
      title: `${cleanTitle} — Concept & Structure`,
      explanation: conceptExplanation,
      codeTitle: entry.codeCaption || `${cleanTitle} HTML5 Example`,
      code: entry.code,
      caption: entry.codeCaption || `Core HTML5 markup for ${cleanTitle}.`,
      hints: entry.notes.slice(0, 2),
    },
    {
      suffix: 's2',
      title: `${cleanTitle} — Live Markup Practice`,
      explanation: practiceExplanation,
      codeTitle: `${cleanTitle} Live Preview Practice`,
      code: entry.code,
      caption: `Customize and preview this ${cleanTitle} markup live.`,
      hints: [
        entry.notes[0] || `Use clean lowercase HTML5 tags and quoted attributes for ${cleanTitle}.`,
        'Run first to view the live preview, then edit text or attributes and re-run.',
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
      title: entry.codeCaption || `${cleanTitle} — Working HTML5 Example`,
      code: entry.code,
      caption: entry.codeCaption || `Working HTML5 markup for ${cleanTitle}.`,
    },
    exercise,
    subtopics,
  };
}

export const HTML_MASTERCLASS_CHAPTERS: SeedChapter[] = HTML_MASTERY_GUIDE_CHAPTERS.map((ch) => ({
  id: ch.id,
  title: ch.title,
  description: ch.description,
  topics: ch.topics.map((t) => buildSeedTopicFromGuide(t, ch)),
}));

export interface HtmlImportResult {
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

export async function importHtmlMasterclassCurriculum(params?: {
  mode?: ContentStatus;
  actorEmail?: string;
  triggerSync?: boolean;
}): Promise<HtmlImportResult> {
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
  for (const ch of HTML_MASTERCLASS_CHAPTERS) {
    if (seenChapterIds.has(ch.id)) failed.push(`Duplicate chapter id: ${ch.id}`);
    seenChapterIds.add(ch.id);
    for (const topic of ch.topics) {
      if (seenTopicIds.has(topic.id)) failed.push(`Duplicate topic id: ${topic.id}`);
      seenTopicIds.add(topic.id);
    }
  }
  if (failed.length > 0) {
    throw new Error(`HTML Masterclass validation failed: ${failed.join('; ')}`);
  }

  const existingCourse = queryOne<{ id: string; status: string }>(
    db,
    `SELECT id, status FROM courses WHERE id = ? OR slug = ?`,
    [HTML_MASTERCLASS_COURSE_ID, HTML_MASTERCLASS_SLUG]
  );

  const shortDesc =
    'Build modern, accessible HTML5 pages across 5 chapters and 30 topics—covering semantics, tables, validated forms, Canvas/SVG, ARIA, and Web APIs with live preview.';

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
        HTML_MASTERCLASS_COURSE_ID,
        HTML_MASTERCLASS_SLUG,
        'HTML5 Mastery Course',
        shortDesc,
        'Follow the complete 5-chapter, 30-topic HTML Mastery Guide end-to-end: HTML Basics, Links/Images/Tables/Lists, Semantic Layout/SEO, Interactive Forms/Canvas/SVG/Media, and Accessibility (ARIA), Web APIs, & Web Components—paired with the dedicated HTML AI Tutor and interactive live browser preview.',
        'CSE',
        'HTML',
        'Beginner',
        10,
        'Elena Morales',
        'Staff Web Accessibility & Frontend Architect',
        'Led semantic design systems and WCAG AA accessibility tooling across high-traffic developer documentation and commerce portals.',
        48700,
        4.9,
        1,
        1,
        '',
        '#EA580C',
        mode,
        3,
        JSON.stringify([
          'Master all 5 chapters and 30 topics of the HTML Mastery Guide with live interactive browser previews',
          'Author semantic HTML5 layouts using <header>, <nav>, <main>, <article>, <aside>, and <footer>',
          'Construct accessible forms with native validation, <canvas>, <svg>, <video>, and ARIA landmarks',
          'Leverage modern HTML APIs including Popover, Shadow DOM Web Components, and SEO metadata',
        ]),
        JSON.stringify(['No prior web development experience needed — starts at 1.1 HTML Introduction']),
        JSON.stringify([
          'Semantic HTML5',
          'Forms & Validation',
          'ARIA & Accessibility',
          'Canvas & SVG',
          'Web Components & APIs',
          'SEO Metadata',
        ]),
        JSON.stringify([
          {
            q: 'Can I preview HTML output live inside the Code Lab?',
            a: 'Yes! Running HTML inside the Code Lab renders a real sandboxed live preview alongside a structured element summary.',
          },
          {
            q: 'Does the AI Tutor know every tag from the HTML Mastery Guide?',
            a: 'Yes — a dedicated HTML AI Tutor API indexes all 5 chapters and 30 topics.',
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
       SET sort_order = 3,
           duration_hours = 10,
           short_description = ?,
           category = 'CSE',
           technology = 'HTML',
           updated_at = ?
       WHERE id = ?`,
      [shortDesc, now, HTML_MASTERCLASS_COURSE_ID]
    );
    skipped.courses += 1;
  }

  const newlyPublishedTopicIds: string[] = [];

  db.run('BEGIN TRANSACTION');
  try {
    for (let chIdx = 0; chIdx < HTML_MASTERCLASS_CHAPTERS.length; chIdx++) {
      const ch = HTML_MASTERCLASS_CHAPTERS[chIdx];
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
          [ch.id, HTML_MASTERCLASS_COURSE_ID, ch.title, ch.description, chIdx, mode, now, now]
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
            `Understand semantic HTML elements and attributes in ${topic.title}`,
            `Render and test interactive HTML5 markup for ${topic.title}`,
            `Ensure accessibility and valid nesting when applying ${topic.title}`,
          ];
          const prereqs =
            chIdx === 0 && tIdx === 0
              ? ['No prior web experience needed']
              : [
                  tIdx > 0
                    ? ch.topics[tIdx - 1].title
                    : HTML_MASTERCLASS_CHAPTERS[chIdx - 1].title,
                ];
          const realWorldApps = [
            'Forms the semantic backbone of web apps, documentation portals, accessible dashboards, and SEO landing pages.',
            'Backed by the HTML Mastery Guide with live interactive browser rendering.',
          ];
          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: topic.title },
            ...topic.theory.map((text) => ({ type: 'paragraph' as const, text })),
            {
              type: 'code',
              language: 'html',
              code: topic.codeExample.code,
              caption: topic.codeExample.caption,
            },
          ];
          const codeExampleObj: SubtopicCodeExample = {
            language: 'html',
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
              HTML_MASTERCLASS_COURSE_ID,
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
             VALUES (?, ?, NULL, 'html', ?, ?, ?, 0)`,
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
            ) VALUES (?, ?, NULL, 'html', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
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
              `Course: HTML5 Mastery Course`,
              `Chapter: ${ch.title}`,
              `Topic: ${topic.title}`,
              `Summary: ${topic.summary}`,
              ...topic.theory,
              `Working HTML5 Example:\n${topic.codeExample.code}`,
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
                HTML_MASTERCLASS_COURSE_ID,
                ch.id,
                topic.id,
                revId,
                chunkText,
                JSON.stringify({
                  source: 'html_mastery_guide_pdf',
                  courseTitle: 'HTML5 Mastery Course',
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
              { type: 'code', language: 'html', code: sub.code, caption: sub.caption },
            ];
            const subCodeExamples: SubtopicCodeExample[] = [
              {
                language: 'html',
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
    [HTML_MASTERCLASS_COURSE_ID]
  );
  const dbTopics = queryAll<{ id: string; exercise_json: string | null }>(
    db,
    `SELECT id, exercise_json FROM topics WHERE course_id = ? AND status != 'deleted'`,
    [HTML_MASTERCLASS_COURSE_ID]
  );
  const dbSubtopics = queryAll<{ id: string }>(
    db,
    `SELECT s.id FROM subtopics s JOIN topics t ON t.id = s.topic_id WHERE t.course_id = ?`,
    [HTML_MASTERCLASS_COURSE_ID]
  );

  if (triggerSync && newlyPublishedTopicIds.length > 0) {
    scheduleBackgroundSync(500);
  }

  return {
    courseId: HTML_MASTERCLASS_COURSE_ID,
    courseSlug: HTML_MASTERCLASS_SLUG,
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
        dbTopics.length >= 30 &&
        dbSubtopics.length >= 60,
    },
  };
}
