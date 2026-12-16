import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryAll,
  queryOne,
} from './db.ts';
import { computeLocalDeterministicVector, scheduleBackgroundSync } from './knowledge.ts';
import { CSS_MASTERY_GUIDE_CHAPTERS } from '../shared/css-mastery-guide.ts';
import type { GuideChapterEntry, GuideTopicEntry } from '../shared/python-guide-types.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export const CSS_MASTERCLASS_COURSE_ID = 'css-masterclass';
export const CSS_MASTERCLASS_SLUG = 'css-mastery-course';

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
    `Part of Chapter ${chapter.number} (${chapter.title}) in the CSS Mastery Guide. Click Run to apply your stylesheet live onto a structured showcase DOM inside the preview panel.`
  );

  const exercise: SubtopicExercise = {
    language: 'css',
    prompt: `Style and preview "${cleanTitle}" in modern CSS3 from Chapter ${chapter.number}.`,
    instructions: [
      `Review the starter CSS declarations and click Run to render your stylesheet against the interactive DOM preview.`,
      `Tweak colors, spacing, selectors, or grid/flex properties for ${cleanTitle} and verify the updated layout.`,
    ],
    starterCode: entry.code,
    solutionCode: entry.code,
    hint: entry.notes[0] || `Check selector specificity and property syntax for ${cleanTitle}.`,
    testDescription: `Parses cleanly and renders visual styling demonstrating ${cleanTitle}.`,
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
      : `Adjust CSS rules for ${cleanTitle} and observe instant visual feedback in the live style preview.`,
  ].join(' ');

  const subtopics: SeedSubtopic[] = [
    {
      suffix: 's1',
      title: `${cleanTitle} — Concept & Cascade`,
      explanation: conceptExplanation,
      codeTitle: entry.codeCaption || `${cleanTitle} CSS3 Rules`,
      code: entry.code,
      caption: entry.codeCaption || `Core CSS3 rules for ${cleanTitle}.`,
      hints: entry.notes.slice(0, 2),
    },
    {
      suffix: 's2',
      title: `${cleanTitle} — Live Styling Practice`,
      explanation: practiceExplanation,
      codeTitle: `${cleanTitle} Live Style Lab`,
      code: entry.code,
      caption: `Modify properties and preview ${cleanTitle} live.`,
      hints: [
        entry.notes[0] || `End every CSS declaration with a semicolon inside ${cleanTitle}.`,
        'Run the stylesheet first, then change one rule or color token and re-run.',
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
      title: entry.codeCaption || `${cleanTitle} — Working CSS3 Stylesheet`,
      code: entry.code,
      caption: entry.codeCaption || `Working CSS3 example for ${cleanTitle}.`,
    },
    exercise,
    subtopics,
  };
}

export const CSS_MASTERCLASS_CHAPTERS: SeedChapter[] = CSS_MASTERY_GUIDE_CHAPTERS.map((ch) => ({
  id: ch.id,
  title: ch.title,
  description: ch.description,
  topics: ch.topics.map((t) => buildSeedTopicFromGuide(t, ch)),
}));

export interface CssImportResult {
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

export async function importCssMasterclassCurriculum(params?: {
  mode?: ContentStatus;
  actorEmail?: string;
  triggerSync?: boolean;
}): Promise<CssImportResult> {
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
  for (const ch of CSS_MASTERCLASS_CHAPTERS) {
    if (seenChapterIds.has(ch.id)) failed.push(`Duplicate chapter id: ${ch.id}`);
    seenChapterIds.add(ch.id);
    for (const topic of ch.topics) {
      if (seenTopicIds.has(topic.id)) failed.push(`Duplicate topic id: ${topic.id}`);
      seenTopicIds.add(topic.id);
    }
  }
  if (failed.length > 0) {
    throw new Error(`CSS Masterclass validation failed: ${failed.join('; ')}`);
  }

  const existingCourse = queryOne<{ id: string; status: string }>(
    db,
    `SELECT id, status FROM courses WHERE id = ? OR slug = ?`,
    [CSS_MASTERCLASS_COURSE_ID, CSS_MASTERCLASS_SLUG]
  );

  const shortDesc =
    'Style responsive interfaces across 4 chapters and 24 topics—selectors, box model, positioning, Flexbox, CSS Grid, gradients, transitions, variables, and media queries.';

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
        CSS_MASTERCLASS_COURSE_ID,
        CSS_MASTERCLASS_SLUG,
        'CSS3 & Layout Mastery Course',
        shortDesc,
        'Follow the complete 4-chapter, 24-topic CSS Mastery Guide end-to-end: CSS Basics & Box Model, Display/Positioning/Specificity, Advanced CSS (Gradients, Transforms, Animations, Variables, @media), and Flexbox/Grid/Responsive Web Design—paired with the dedicated CSS AI Tutor and live visual preview.',
        'CSE',
        'CSS',
        'Beginner',
        9,
        'Liam O’Connor',
        'Principal UI Systems & CSS Engineer',
        'Designed responsive component libraries and GPU-smooth animation architectures across developer platforms.',
        45900,
        4.9,
        1,
        1,
        '',
        '#7C3AED',
        mode,
        4,
        JSON.stringify([
          'Master all 4 chapters and 24 topics of the CSS Mastery Guide with live visual preview rendering',
          'Reason accurately about box-sizing: border-box, stacking contexts (z-index), and selector specificity',
          'Architect mobile-first layouts cleanly using Flexbox, CSS Grid auto-fit tracks, and clamp()',
          'Build smooth animations, tooltips, CSS variables, and accessible :focus-visible styling',
        ]),
        JSON.stringify(['Basic HTML familiarity recommended — pairs directly with HTML5 Mastery Course']),
        JSON.stringify([
          'Box Model & Specificity',
          'Positioning & Z-Index',
          'Flexbox & CSS Grid',
          'Responsive Design',
          'Transforms & Keyframes',
          'CSS Variables',
        ]),
        JSON.stringify([
          {
            q: 'How does CSS preview work in the Code Lab?',
            a: 'Your CSS code is injected live onto an interactive showcase DOM template with cards, buttons, tables, navigation, and grid/flex containers so you see visual results immediately.',
          },
          {
            q: 'Is every chapter from the CSS Mastery Guide PDF included?',
            a: 'Yes — all 4 chapters and 24 topics from 1.1 CSS Introduction and Syntax through 4.6 Study Plan and Projects.',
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
       SET sort_order = 4,
           duration_hours = 9,
           short_description = ?,
           category = 'CSE',
           technology = 'CSS',
           updated_at = ?
       WHERE id = ?`,
      [shortDesc, now, CSS_MASTERCLASS_COURSE_ID]
    );
    skipped.courses += 1;
  }

  const newlyPublishedTopicIds: string[] = [];

  db.run('BEGIN TRANSACTION');
  try {
    for (let chIdx = 0; chIdx < CSS_MASTERCLASS_CHAPTERS.length; chIdx++) {
      const ch = CSS_MASTERCLASS_CHAPTERS[chIdx];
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
          [ch.id, CSS_MASTERCLASS_COURSE_ID, ch.title, ch.description, chIdx, mode, now, now]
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
            `Understand the cascade, properties, and behavior of ${topic.title}`,
            `Apply and test CSS rules visually for ${topic.title}`,
            `Avoid layout overflow, specificity wars, and performance traps in ${topic.title}`,
          ];
          const prereqs =
            chIdx === 0 && tIdx === 0
              ? ['Basic HTML familiarity']
              : [
                  tIdx > 0
                    ? ch.topics[tIdx - 1].title
                    : CSS_MASTERCLASS_CHAPTERS[chIdx - 1].title,
                ];
          const realWorldApps = [
            'Powers production design systems, responsive marketing sites, web apps, and accessible UI states.',
            'Backed by the CSS Mastery Guide with live visual preview rendering.',
          ];
          const contentBlocks: ContentBlock[] = [
            { type: 'heading', text: topic.title },
            ...topic.theory.map((text) => ({ type: 'paragraph' as const, text })),
            {
              type: 'code',
              language: 'css',
              code: topic.codeExample.code,
              caption: topic.codeExample.caption,
            },
          ];
          const codeExampleObj: SubtopicCodeExample = {
            language: 'css',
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
              CSS_MASTERCLASS_COURSE_ID,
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
             VALUES (?, ?, NULL, 'css', ?, ?, ?, 0)`,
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
            ) VALUES (?, ?, NULL, 'css', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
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
              `Course: CSS3 & Layout Mastery Course`,
              `Chapter: ${ch.title}`,
              `Topic: ${topic.title}`,
              `Summary: ${topic.summary}`,
              ...topic.theory,
              `Working CSS3 Example:\n${topic.codeExample.code}`,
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
                CSS_MASTERCLASS_COURSE_ID,
                ch.id,
                topic.id,
                revId,
                chunkText,
                JSON.stringify({
                  source: 'css_mastery_guide_pdf',
                  courseTitle: 'CSS3 & Layout Mastery Course',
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
              { type: 'code', language: 'css', code: sub.code, caption: sub.caption },
            ];
            const subCodeExamples: SubtopicCodeExample[] = [
              {
                language: 'css',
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
    [CSS_MASTERCLASS_COURSE_ID]
  );
  const dbTopics = queryAll<{ id: string; exercise_json: string | null }>(
    db,
    `SELECT id, exercise_json FROM topics WHERE course_id = ? AND status != 'deleted'`,
    [CSS_MASTERCLASS_COURSE_ID]
  );
  const dbSubtopics = queryAll<{ id: string }>(
    db,
    `SELECT s.id FROM subtopics s JOIN topics t ON t.id = s.topic_id WHERE t.course_id = ?`,
    [CSS_MASTERCLASS_COURSE_ID]
  );

  if (triggerSync && newlyPublishedTopicIds.length > 0) {
    scheduleBackgroundSync(500);
  }

  return {
    courseId: CSS_MASTERCLASS_COURSE_ID,
    courseSlug: CSS_MASTERCLASS_SLUG,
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
        dbChapters.length >= 4 &&
        dbTopics.length >= 24 &&
        dbSubtopics.length >= 48,
    },
  };
}
