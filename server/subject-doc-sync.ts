import {
  executeSql,
  generateId,
  getDb,
  persistDatabase,
  queryOne,
  slugify,
} from './db.ts';
import { computeLocalDeterministicVector } from './knowledge.ts';
import type {
  ContentBlock,
  ContentStatus,
  DifficultyLevel,
  SubtopicCodeExample,
  SubtopicExercise,
} from './types.ts';

export interface SubjectDocTopicSyncInput {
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

export interface SubjectDocSyncPayload {
  subjectId: string;
  slug: string;
  title: string;
  category: string;
  technology: string;
  difficulty: DifficultyLevel;
  description: string;
  courseId: string;
  status: 'draft' | 'published';
  topics: SubjectDocTopicSyncInput[];
  actorEmail: string;
}

export interface SubjectDocSyncResult {
  courseId: string;
  courseSlug: string;
  chaptersSynced: number;
  topicsSynced: number;
  chunksIndexed: number;
  firstTopicId: string | null;
}

function inferCodeLanguage(technology: string): 'python' | 'sql' | 'javascript' | 'java' {
  const lower = technology.toLowerCase();
  if (lower.includes('sql') || lower.includes('postgres') || lower.includes('mysql') || lower.includes('database')) {
    return 'sql';
  }
  if (lower.includes('java') && !lower.includes('javascript')) {
    return 'java';
  }
  if (lower.includes('javascript') || lower.includes('typescript') || lower.includes('react') || lower.includes('node')) {
    return 'javascript';
  }
  return 'python';
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || generateId(fallbackPrefix);
}

/**
 * Synchronizes a Firestore Subject Curriculum Document into the live curriculum tables
 * and AI Teacher Knowledge Base in the exact (chapterIndex, topicIndex) order.
 * Chunks and embeddings are written synchronously so the AI Teacher starts teaching immediately.
 */
export async function syncSubjectDocToCurriculum(
  payload: SubjectDocSyncPayload
): Promise<SubjectDocSyncResult> {
  const db = await getDb();
  const now = new Date().toISOString();

  const courseId = sanitizeId(payload.courseId || payload.subjectId, 'course');
  const courseSlug = sanitizeId(payload.slug || slugify(payload.title), 'subject');
  const title = payload.title.trim().slice(0, 160);
  const category = (payload.category || 'Python').trim().slice(0, 80);
  const technology = (payload.technology || category || 'Python').trim().slice(0, 80);
  const difficulty: DifficultyLevel =
    payload.difficulty === 'Intermediate' || payload.difficulty === 'Advanced'
      ? payload.difficulty
      : 'Beginner';
  const description =
    payload.description.trim().slice(0, 1000) ||
    `Structured ${title} curriculum powered by your official subject document and the interactive AI Teacher.`;
  const status: ContentStatus = payload.status === 'draft' ? 'draft' : 'published';
  const codeLang = inferCodeLanguage(technology);

  // Strictly preserve user-defined (chapterIndex, topicIndex) order
  const orderedTopics = [...payload.topics]
    .filter((t) => t && typeof t.title === 'string' && t.title.trim().length > 0)
    .sort((a, b) => {
      if (a.chapterIndex !== b.chapterIndex) return a.chapterIndex - b.chapterIndex;
      return a.topicIndex - b.topicIndex;
    });

  if (orderedTopics.length === 0) {
    throw new Error('Subject document must contain at least one topic.');
  }

  // Group into ordered chapters
  const chapterMap = new Map<
    number,
    { chapterIndex: number; chapterTitle: string; topics: SubjectDocTopicSyncInput[] }
  >();
  for (const t of orderedTopics) {
    const chIdx = Math.max(0, Math.floor(Number(t.chapterIndex) || 0));
    const chTitle = (t.chapterTitle || `Chapter ${chIdx + 1}`).trim().slice(0, 160);
    const group = chapterMap.get(chIdx);
    if (!group) {
      chapterMap.set(chIdx, { chapterIndex: chIdx, chapterTitle: chTitle, topics: [t] });
    } else {
      group.topics.push(t);
    }
  }
  const chapters = [...chapterMap.values()].sort((a, b) => a.chapterIndex - b.chapterIndex);

  let chunksIndexed = 0;
  let firstTopicId: string | null = null;
  let resolvedCourseId = courseId;
  let resolvedSlug = courseSlug;

  db.run('BEGIN TRANSACTION');
  try {
    // 1. Upsert the Course record (place custom subject-doc courses at the top of the catalog)
    const existingCourse = queryOne<{ id: string; slug: string; sort_order: number }>(
      db,
      `SELECT id, slug, sort_order FROM courses WHERE id = ? OR slug = ?`,
      [courseId, courseSlug]
    );
    resolvedCourseId = existingCourse ? existingCourse.id : courseId;
    resolvedSlug = existingCourse ? existingCourse.slug : courseSlug;
    const durationHours = Math.max(1, Math.round((orderedTopics.length * 15) / 60));

    if (existingCourse) {
      executeSql(
        db,
        `UPDATE courses
         SET title = ?, short_description = ?, description = ?, category = ?, technology = ?,
             difficulty = ?, duration_hours = ?, status = ?, sort_order = -2, updated_at = ?
         WHERE id = ?`,
        [
          title,
          description.slice(0, 220),
          description,
          category,
          technology,
          difficulty,
          durationHours,
          status,
          now,
          resolvedCourseId,
        ]
      );
    } else {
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
          resolvedCourseId,
          resolvedSlug,
          title,
          description.slice(0, 220),
          description,
          category,
          technology,
          difficulty,
          durationHours,
          'Kestrel AI Faculty',
          `${technology} Curriculum Lead`,
          `Interactive subject curriculum driven directly by your stored ${title} documentation.`,
          1200,
          4.9,
          1,
          1,
          '/src/assets/images/course_python_ai_1796973098043.jpg',
          '#059669',
          status,
          -2,
          JSON.stringify(
            chapters.slice(0, 5).map((ch) => `Master ${ch.chapterTitle} with guided AI coaching`)
          ),
          JSON.stringify(['No external setup required — learn step by step with the AI Teacher']),
          JSON.stringify([technology, category, 'Interactive Lab']),
          JSON.stringify([]),
          now,
          now,
        ]
      );
    }

    // 2. Clean out previous curriculum rows, RAG chunks, and cached AI responses for this course
    // so the exact new Subject Doc order takes effect cleanly without stale topics
    executeSql(
      db,
      `DELETE FROM content_embeddings WHERE chunk_id IN (SELECT id FROM knowledge_chunks WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(db, `DELETE FROM knowledge_chunks WHERE course_id = ?`, [resolvedCourseId]);
    executeSql(
      db,
      `DELETE FROM ai_response_cache WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(
      db,
      `DELETE FROM learning_content WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(
      db,
      `DELETE FROM code_examples WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(
      db,
      `DELETE FROM exercises WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(
      db,
      `DELETE FROM curriculum_revisions WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(
      db,
      `DELETE FROM subtopics WHERE topic_id IN (SELECT id FROM topics WHERE course_id = ?)`,
      [resolvedCourseId]
    );
    executeSql(db, `DELETE FROM topics WHERE course_id = ?`, [resolvedCourseId]);
    executeSql(db, `DELETE FROM chapters WHERE course_id = ?`, [resolvedCourseId]);

    // 3. Insert Chapters, Topics, Subtopics, Revisions & Active Knowledge Chunks in EXACT order
    const usedTopicIds = new Set<string>();
    let globalTopicOrder = 0;

    for (let chPos = 0; chPos < chapters.length; chPos++) {
      const ch = chapters[chPos];
      const chapterId = sanitizeId(`${resolvedCourseId}-ch-${String(chPos + 1).padStart(2, '0')}`, 'ch');

      executeSql(
        db,
        `INSERT INTO chapters (id, course_id, title, description, sort_order, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          chapterId,
          resolvedCourseId,
          ch.chapterTitle,
          `Topics in ${ch.chapterTitle} (${ch.topics.length} lessons in official document order).`,
          chPos,
          status,
          now,
          now,
        ]
      );

      for (let tPos = 0; tPos < ch.topics.length; tPos++) {
        const topic = ch.topics[tPos];
        globalTopicOrder += 1;
        let topicId = sanitizeId(`${resolvedCourseId}-${topic.topicId || `t-${globalTopicOrder}`}`, 'topic');
        if (usedTopicIds.has(topicId)) {
          topicId = `${topicId}-${globalTopicOrder}`;
        }
        usedTopicIds.add(topicId);
        if (!firstTopicId) firstTopicId = topicId;

        const topicTitle = topic.title.trim().slice(0, 160);
        const topicBody = (topic.content || topic.summary || `Official teaching notes for ${topicTitle}.`)
          .trim()
          .slice(0, 30000);
        const topicSummary = (
          topic.summary?.trim() ||
          topicBody.split(/\n+/)[0]?.slice(0, 260) ||
          `Learn ${topicTitle} step by step.`
        ).slice(0, 600);
        const topicDiff: DifficultyLevel =
          topic.difficulty === 'Intermediate' || topic.difficulty === 'Advanced'
            ? topic.difficulty
            : difficulty;

        const codeSnippet = (topic.codeExample || '').trim().slice(0, 8000);
        const defaultCode =
          codeSnippet ||
          (codeLang === 'python'
            ? `# ${topicTitle}\nprint("Practicing: ${topicTitle.replace(/"/g, "'")}")\n`
            : codeLang === 'sql'
            ? `-- ${topicTitle}\nSELECT '${topicTitle.replace(/'/g, "''")}' AS topic;\n`
            : `// ${topicTitle}\nconsole.log("Practicing: ${topicTitle.replace(/"/g, "'")}");\n`);

        const codeExampleObj: SubtopicCodeExample = {
          language: codeLang,
          title: `${topicTitle} Example`,
          code: defaultCode,
          caption: `Runnable ${technology} example for ${topicTitle}.`,
        };

        const exerciseObj: SubtopicExercise = {
          language: codeLang,
          prompt: `Apply what you learned in "${topicTitle}" using the starter code below.`,
          instructions: [
            `Review the explanation for ${topicTitle} with the AI Teacher.`,
            `Run and modify the starter code in the Code Lab to verify how ${topicTitle} behaves.`,
          ],
          starterCode: defaultCode,
          solutionCode: defaultCode,
          hint: `Follow the syntax and concepts explained in the ${topicTitle} notes.`,
          expectedOutputContains: [],
          testDescription: `Execute valid ${technology} code demonstrating ${topicTitle}.`,
        };

        const paragraphs = topicBody
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

        const contentBlocks: ContentBlock[] = [
          { type: 'heading', text: topicTitle },
          ...paragraphs.slice(0, 12).map((p) => ({ type: 'paragraph' as const, text: p })),
          {
            type: 'code',
            language: codeLang,
            code: defaultCode,
            caption: codeExampleObj.caption,
          },
        ];

        const prereqs =
          tPos > 0
            ? [ch.topics[tPos - 1].title]
            : chPos > 0
            ? [chapters[chPos - 1].chapterTitle]
            : [];

        const objectives = [
          `Understand the core concepts of ${topicTitle} from the official ${title} guide`,
          `Apply ${topicTitle} in hands-on ${technology} examples`,
          `Verify understanding with the AI Teacher before moving to the next topic`,
        ];

        const revId = generateId('rev');

        executeSql(
          db,
          `INSERT INTO topics (
            id, course_id, chapter_id, slug, title, summary, description, difficulty,
            duration_minutes, xp_reward, sort_order, status, learning_objectives_json,
            prerequisites_json, important_concepts_json, real_world_apps_json,
            content_blocks_json, code_example_json, exercise_json, quiz_json,
            current_revision_id, current_revision_number, synced_revision_id,
            synced_revision_number, sync_status, last_synced_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, 1, ?, ?, ?, ?)`,
          [
            topicId,
            resolvedCourseId,
            chapterId,
            topicId,
            topicTitle,
            topicSummary,
            topicBody,
            topicDiff,
            15,
            100,
            tPos,
            status,
            JSON.stringify(objectives),
            JSON.stringify(prereqs),
            JSON.stringify(paragraphs.slice(0, 3)),
            JSON.stringify([`Practical ${technology} workflows using ${topicTitle}.`]),
            JSON.stringify(contentBlocks),
            JSON.stringify(codeExampleObj),
            JSON.stringify(exerciseObj),
            revId,
            status === 'published' ? revId : null,
            status === 'published' ? 'synced' : 'draft',
            status === 'published' ? now : null,
            now,
            now,
          ]
        );

        // Revision + learning_content + code_examples + exercises
        executeSql(
          db,
          `INSERT INTO curriculum_revisions (id, topic_id, revision_number, snapshot_json, status, created_by, created_at)
           VALUES (?, ?, 1, ?, 'active', ?, ?)`,
          [
            revId,
            topicId,
            JSON.stringify({ title: topicTitle, summary: topicSummary, description: topicBody }),
            payload.actorEmail,
            now,
          ]
        );

        executeSql(
          db,
          `INSERT INTO learning_content (id, topic_id, subtopic_id, revision_id, content_blocks_json, markdown_body, created_at)
           VALUES (?, ?, NULL, ?, ?, ?, ?)`,
          [generateId('lc'), topicId, revId, JSON.stringify(contentBlocks), topicBody, now]
        );

        executeSql(
          db,
          `INSERT INTO code_examples (id, topic_id, subtopic_id, language, title, code, caption, sort_order)
           VALUES (?, ?, NULL, ?, ?, ?, ?, 0)`,
          [generateId('ce'), topicId, codeLang, codeExampleObj.title, defaultCode, codeExampleObj.caption]
        );

        executeSql(
          db,
          `INSERT INTO exercises (
            id, topic_id, subtopic_id, language, prompt, instructions_json,
            starter_code, solution_code, hints_json, sql_setup,
            expected_output_json, expected_sql_json, test_description, difficulty
          ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?, ?)`,
          [
            generateId('ex'),
            topicId,
            codeLang,
            exerciseObj.prompt,
            JSON.stringify(exerciseObj.instructions),
            exerciseObj.starterCode,
            exerciseObj.solutionCode,
            JSON.stringify([exerciseObj.hint]),
            JSON.stringify([]),
            exerciseObj.testDescription,
            topicDiff,
          ]
        );

        // Immediately write active Knowledge Chunk + Embedding so AI Teacher teaches this exact doc right away!
        if (status === 'published') {
          const chunkContent = [
            `Course: ${title} (${technology})`,
            `Chapter ${chPos + 1}: ${ch.chapterTitle}`,
            `Topic ${globalTopicOrder}: ${topicTitle} (Difficulty: ${topicDiff})`,
            prereqs.length > 0 ? `Previous Topic: ${prereqs.join(', ')}` : '',
            `Summary: ${topicSummary}`,
            `Official Subject Document Notes:\n${topicBody}`,
            codeSnippet ? `Official Code Example (${codeLang}):\n${codeSnippet}` : '',
          ]
            .filter(Boolean)
            .join('\n\n')
            .slice(0, 12000);

          const chunkId = generateId('chk');
          executeSql(
            db,
            `INSERT INTO knowledge_chunks (
              id, course_id, chapter_id, topic_id, subtopic_id, revision_id,
              chunk_index, chunk_type, content, metadata_json, is_active, created_at
            ) VALUES (?, ?, ?, ?, NULL, ?, 0, 'topic_overview', ?, ?, 1, ?)`,
            [
              chunkId,
              resolvedCourseId,
              chapterId,
              topicId,
              revId,
              chunkContent,
              JSON.stringify({
                courseTitle: title,
                chapterTitle: ch.chapterTitle,
                topicTitle,
                prerequisites: prereqs,
                revisionNumber: 1,
                source: 'firestore_subject_doc',
              }),
              now,
            ]
          );

          const vec = computeLocalDeterministicVector(chunkContent);
          executeSql(
            db,
            `INSERT INTO content_embeddings (id, chunk_id, model, dimensions, vector_json, created_at)
             VALUES (?, ?, 'local-hybrid-embed-128', ?, ?, ?)`,
            [generateId('emb'), chunkId, vec.length, JSON.stringify(vec), now]
          );
          chunksIndexed += 1;
        }
      }
    }

    db.run('COMMIT');
    persistDatabase();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return {
    courseId: resolvedCourseId,
    courseSlug: resolvedSlug,
    chaptersSynced: chapters.length,
    topicsSynced: orderedTopics.length,
    chunksIndexed,
    firstTopicId,
  };
}
