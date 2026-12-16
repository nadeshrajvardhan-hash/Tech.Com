import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server.ts';
import { setDatabaseFilePath, getDb } from '../server/db.ts';
import { setTestTokenVerifier, PLATFORM_OWNER_EMAIL } from '../server/auth.ts';
import {
  processAllPendingSyncJobs,
  retrieveCurriculumKnowledge,
  setTestFailNextSyncAttempts,
} from '../server/knowledge.ts';
import { setTestFailNextAiCalls } from '../server/ai-agent.ts';
import { shutdownAllKernels } from '../server/runtime.ts';

async function runTests() {
  process.env.NODE_ENV = 'test';
  process.env.KESTREL_USE_LOCAL_EMBEDDINGS = 'true';
  process.env.KESTREL_MOCK_LLM_FOR_TESTS = 'true';

  setDatabaseFilePath(':memory:');
  await getDb();

  setTestTokenVerifier((token) => {
    if (token === 'owner-token') {
      return {
        uid: 'owner_uid_1',
        email: PLATFORM_OWNER_EMAIL,
        emailVerified: true,
        name: 'Platform Owner',
        isOwner: true,
      };
    }
    if (token === 'student-token') {
      return {
        uid: 'student_uid_1',
        email: 'student@example.com',
        emailVerified: true,
        name: 'Test Student',
        isOwner: false,
      };
    }
    return null;
  });

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  async function req(
    method: string,
    urlPath: string,
    opts: { token?: string; body?: unknown } = {}
  ): Promise<{ status: number; data: Record<string, any> }> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    let data: Record<string, any> = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { status: res.status, data };
  }

  try {
    // 1. Unauthenticated admin access -> 401
    const unauth = await req('GET', '/api/admin/curriculum');
    assert.equal(unauth.status, 401, 'Unauthenticated GET /api/admin/curriculum must return 401');

    const unauthPost = await req('POST', '/api/admin/courses', { body: { title: 'Blocked' } });
    assert.equal(unauthPost.status, 401, 'Unauthenticated POST /api/admin/courses must return 401');

    // 2. Authenticated non-owner access -> 403
    const nonOwner = await req('GET', '/api/admin/curriculum', { token: 'student-token' });
    assert.equal(nonOwner.status, 403, 'Non-owner GET /api/admin/curriculum must return 403');

    const nonOwnerPost = await req('POST', '/api/admin/courses', {
      token: 'student-token',
      body: { title: 'Blocked' },
    });
    assert.equal(nonOwnerPost.status, 403, 'Non-owner POST /api/admin/courses must return 403');

    // 3. Owner creates Course -> Chapter -> Draft Topic -> Subtopic
    const courseRes = await req('POST', '/api/admin/courses', {
      token: 'owner-token',
      body: {
        title: 'Quantum Vector Systems',
        shortDescription: 'Advanced vector calculus and embeddings.',
        description: 'End-to-end course on quantum vector embeddings.',
        category: 'AI Engineering',
        technology: 'Python',
        difficulty: 'Intermediate',
        durationHours: 6,
        status: 'published',
      },
    });
    assert.equal(courseRes.status, 201, `Expected 201 creating course, got ${courseRes.status}: ${JSON.stringify(courseRes.data)}`);
    const courseId = courseRes.data.id as string;
    const courseSlug = courseRes.data.slug as string;

    const chapterRes = await req('POST', '/api/admin/chapters', {
      token: 'owner-token',
      body: {
        courseId,
        title: 'Chapter 1: Hyperdimensional Vectors',
        description: 'Foundations of high-dimensional vector indexing.',
        status: 'published',
      },
    });
    assert.equal(chapterRes.status, 201, `Expected 201 creating chapter, got ${chapterRes.status}`);
    const chapterId = chapterRes.data.id as string;

    const draftTopicRes = await req('POST', '/api/admin/topics', {
      token: 'owner-token',
      body: {
        courseId,
        chapterId,
        title: 'Zeta Cosine Indexing',
        summary: 'Draft-only secret phrase: ZETA_DRAFT_ALPHA_991.',
        description: 'Explanation containing ZETA_DRAFT_ALPHA_991 for draft isolation test.',
        learningObjectives: ['Understand cosine normalization'],
        status: 'draft',
      },
    });
    assert.equal(draftTopicRes.status, 201, `Expected 201 creating draft topic, got ${draftTopicRes.status}: ${JSON.stringify(draftTopicRes.data)}`);
    const topicId = draftTopicRes.data.id as string;

    // Drain any queued jobs
    await processAllPendingSyncJobs();

    // Draft topic MUST NOT appear in public published curriculum or RAG retrieval
    const pubBefore = await req('GET', '/api/curriculum/published');
    assert.equal(pubBefore.status, 200);
    const createdCoursePubBefore = (pubBefore.data.courses as any[]).find((c) => c.id === courseId);
    const draftInPub = createdCoursePubBefore?.chapters
      ?.flatMap((ch: any) => ch.topics)
      ?.find((t: any) => t.id === topicId);
    assert.equal(draftInPub, undefined, 'Draft topic must never appear in /api/curriculum/published');

    const draftRag = await retrieveCurriculumKnowledge({
      queryText: 'ZETA_DRAFT_ALPHA_991',
      topicId,
      topK: 5,
    });
    assert.equal(
      draftRag.chunks.some((c) => c.content.includes('ZETA_DRAFT_ALPHA_991')),
      false,
      'Draft topic content must never be retrieved by RAG'
    );

    // 4. Publish Topic -> Revision v1 -> Background Sync -> AI Retrieval returns v1
    const publishRes = await req('PUT', `/api/admin/topics/${topicId}`, {
      token: 'owner-token',
      body: {
        status: 'published',
        summary: 'Official v1 summary with UNIQUE_V1_MARKER_773.',
        description: 'Detailed explanation of UNIQUE_V1_MARKER_773 cosine normalization.',
      },
    });
    assert.equal(publishRes.status, 200);
    await processAllPendingSyncJobs();

    const pubAfter = await req('GET', '/api/curriculum/published');
    const createdCoursePubAfter = (pubAfter.data.courses as any[]).find((c) => c.id === courseId);
    const topicPubV1 = createdCoursePubAfter?.chapters
      ?.flatMap((ch: any) => ch.topics)
      ?.find((t: any) => t.id === topicId);
    assert.ok(topicPubV1, 'Published topic must appear in /api/curriculum/published');
    assert.equal(topicPubV1.syncStatus, 'synced', 'Published topic must reach syncStatus=synced');

    const v1Rag = await retrieveCurriculumKnowledge({
      queryText: 'UNIQUE_V1_MARKER_773 cosine normalization',
      topicId,
      topK: 5,
    });
    assert.ok(
      v1Rag.chunks.some((c) => c.content.includes('UNIQUE_V1_MARKER_773')),
      'RAG retrieval must return v1 published chunks'
    );

    // Call AI Teaching Agent in teach_me mode -> grounded in v1
    const aiResV1 = await req('POST', '/api/ai/teach', {
      token: 'student-token',
      body: {
        mode: 'teach_me',
        courseId: courseSlug,
        topicId,
        languageStyle: 'simple_english',
        level: 'beginner',
      },
    });
    assert.equal(aiResV1.status, 200, `AI teach failed: ${JSON.stringify(aiResV1.data)}`);
    assert.ok(aiResV1.data.reply && aiResV1.data.reply.length > 20, 'AI response must be non-empty');
    assert.equal(aiResV1.data.groundedInOfficialCurriculum, true, 'AI response must be grounded in official curriculum');
    assert.ok(aiResV1.data.sources.length > 0, 'AI response must cite synced curriculum sources');

    // 5. Edit published topic -> Revision v2 -> Cache invalidated & stale v1 excluded
    const editRes = await req('PUT', `/api/admin/topics/${topicId}`, {
      token: 'owner-token',
      body: {
        status: 'published',
        summary: 'Official v2 summary with UNIQUE_V2_MARKER_884.',
        description: 'Updated explanation of UNIQUE_V2_MARKER_884 with improved math.',
      },
    });
    assert.equal(editRes.status, 200);
    await processAllPendingSyncJobs();

    const v2Rag = await retrieveCurriculumKnowledge({
      queryText: 'UNIQUE_V2_MARKER_884 UNIQUE_V1_MARKER_773',
      topicId,
      topK: 10,
    });
    assert.ok(
      v2Rag.chunks.some((c) => c.content.includes('UNIQUE_V2_MARKER_884')),
      'RAG retrieval must return updated v2 chunks'
    );
    assert.equal(
      v2Rag.chunks.some((c) => c.content.includes('UNIQUE_V1_MARKER_773')),
      false,
      'RAG retrieval must NEVER return stale v1 chunks after v2 sync'
    );

    // 6. Fault injection -> Failed sync job -> Not falsely marked synced -> Retry succeeds
    setTestFailNextSyncAttempts(3);
    const failEditRes = await req('PUT', `/api/admin/topics/${topicId}`, {
      token: 'owner-token',
      body: {
        status: 'published',
        summary: 'Official v3 summary with UNIQUE_V3_MARKER_552.',
        description: 'v3 explanation that triggers simulated embedding outage first.',
      },
    });
    assert.equal(failEditRes.status, 200);
    await processAllPendingSyncJobs();

    const jobsRes = await req('GET', '/api/admin/knowledge/jobs', { token: 'owner-token' });
    assert.equal(jobsRes.status, 200);
    const failedJob = (jobsRes.data.jobs as any[]).find(
      (j) => j.targetId === topicId && j.status === 'failed'
    );
    assert.ok(failedJob, 'Failed sync job must be recorded with status=failed');
    assert.ok(failedJob.lastError, 'Failed sync job must store lastError diagnostic');

    const retryRes = await req('POST', `/api/admin/knowledge/retry/${failedJob.id}`, {
      token: 'owner-token',
    });
    assert.equal(retryRes.status, 200, `Retry failed: ${JSON.stringify(retryRes.data)}`);
    await processAllPendingSyncJobs();

    const v3Rag = await retrieveCurriculumKnowledge({
      queryText: 'UNIQUE_V3_MARKER_552',
      topicId,
      topK: 5,
    });
    assert.ok(
      v3Rag.chunks.some((c) => c.content.includes('UNIQUE_V3_MARKER_552')),
      'Retried sync job must successfully index v3 content'
    );

    // 7. Immediate exclusion on delete (even BEFORE background jobs finish)
    const delRes = await req('DELETE', `/api/admin/topics/${topicId}`, {
      token: 'owner-token',
    });
    assert.equal(delRes.status, 200);

    const deletedRag = await retrieveCurriculumKnowledge({
      queryText: 'UNIQUE_V3_MARKER_552',
      topicId,
      topK: 5,
    });
    assert.equal(
      deletedRag.chunks.some((c) => c.topicId === topicId),
      false,
      'Deleted topic must be IMMEDIATELY excluded from RAG retrieval'
    );

    const pubAfterDel = await req('GET', '/api/curriculum/published');
    const courseAfterDel = (pubAfterDel.data.courses as any[]).find((c) => c.id === courseId);
    const deletedInPub = courseAfterDel?.chapters
      ?.flatMap((ch: any) => ch.topics)
      ?.find((t: any) => t.id === topicId);
    assert.equal(deletedInPub, undefined, 'Deleted topic must disappear immediately from published API');

    // 8. Adaptive Student Mastery rules
    const seededTopicId = pubAfterDel.data.courses[0].chapters[0].topics[0].id as string;
    const seededCourseId = pubAfterDel.data.courses[0].slug as string;

    // Viewing a lesson alone MUST NOT grant mastery
    const viewRes = await req('POST', '/api/student/lesson-complete', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        eventType: 'view',
      },
    });
    assert.equal(viewRes.status, 200);
    assert.equal(viewRes.data.masteryScore, 0, 'Viewing alone must not grant mastery score');
    assert.equal(viewRes.data.completed, false, 'Viewing alone must not mark topic completed');

    // Failing an exercise records misconception and keeps low mastery
    const failAttemptRes = await req('POST', '/api/student/lesson-complete', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        eventType: 'exercise_attempt',
        passed: false,
        misunderstoodConcept: 'variable reassignment',
      },
    });
    assert.equal(failAttemptRes.status, 200);
    assert.equal(failAttemptRes.data.incorrectAnswers, 1);
    assert.ok(
      (failAttemptRes.data.misunderstoodConcepts as string[]).includes('variable reassignment'),
      'Misunderstood concept should be tracked for AI remediation'
    );

    // Passing coding exercise raises mastery
    const passAttemptRes = await req('POST', '/api/student/lesson-complete', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        eventType: 'exercise_attempt',
        passed: true,
      },
    });
    assert.equal(passAttemptRes.status, 200);
    assert.ok(passAttemptRes.data.masteryScore >= 60, 'Passing exercise should increase mastery score');
    assert.equal(passAttemptRes.data.completed, true);

    // 9. Topic-Aware Classroom Workspace, Visuals, Videos, Diagrams & Runtimes
    const wsRes = await req('GET', `/api/learning/topic/${seededTopicId}/workspace`);
    assert.equal(wsRes.status, 200);
    assert.ok(wsRes.data.workspace.visuals.length > 0, 'Topic workspace must provide visuals');
    assert.ok(wsRes.data.workspace.videos.length > 0, 'Topic workspace must provide video lessons');
    assert.ok(wsRes.data.workspace.diagram.nodes.length >= 3, 'Topic workspace must provide interactive diagram');
    assert.ok(wsRes.data.workspace.exercises.length >= 4, 'Topic workspace must provide multi-type exercises');

    const visRes = await req('GET', `/api/learning/topic/${seededTopicId}/visuals`);
    assert.equal(visRes.status, 200);
    assert.ok(visRes.data.visuals.length > 0);

    const rtRes = await req('GET', '/api/runtimes');
    assert.equal(rtRes.status, 200);
    const pyRt = (rtRes.data.runtimes as any[]).find((r) => r.language === 'python');
    assert.equal(pyRt?.available, true, 'Python 3 runtime must be available');

    // 10. Persistent Python 3 Notebook Kernel (Cell 1 -> Cell 2 -> Cell 3 variable persistence + Restart)
    const nbRes = await req('POST', '/api/notebooks', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        language: 'python',
        forceNew: true,
      },
    });
    assert.equal(nbRes.status, 201);
    const nbId = nbRes.data.notebook.id as string;

    const c1 = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-1', language: 'python', code: 'x = 100' },
    });
    assert.equal(c1.status, 200);
    assert.equal(c1.data.output.exitCode, 0);

    const c2 = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-2', language: 'python', code: 'y = 200' },
    });
    assert.equal(c2.status, 200);
    assert.equal(c2.data.output.exitCode, 0);

    const c3 = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-3', language: 'python', code: 'print(x + y)' },
    });
    assert.equal(c3.status, 200);
    assert.equal(c3.data.output.stdout.trim(), '300', 'Cell 3 must read x and y persisted from Cell 1 & 2');

    // Upload file into confined session directory and read it from Python
    const upRes = await req('POST', `/api/notebooks/${nbId}/files`, {
      token: 'student-token',
      body: { name: 'metrics.txt', content: 'KESTREL_DATA_42' },
    });
    assert.equal(upRes.status, 201);

    const readPy = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-file', language: 'python', code: 'print(open("metrics.txt").read())' },
    });
    assert.equal(readPy.status, 200);
    assert.equal(readPy.data.output.stdout.trim(), 'KESTREL_DATA_42');

    // Restart runtime clears Python session memory
    const rstRes = await req('POST', `/api/notebooks/${nbId}/restart`, { token: 'student-token' });
    assert.equal(rstRes.status, 200);
    const afterReset = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-after', language: 'python', code: 'print(x)' },
    });
    assert.equal(afterReset.status, 200);
    assert.notEqual(afterReset.data.output.exitCode, 0, 'Restarted kernel must clear old variable x');

    // 11. Multi-Language Real Runtimes: SQL, JavaScript, TypeScript, C (GCC)
    const sqlRun = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: {
        cellId: 'cell-sql',
        language: 'sql',
        code: 'SELECT c.name, o.amount FROM customers c INNER JOIN orders o ON c.customer_id = o.customer_id ORDER BY o.amount DESC;',
      },
    });
    assert.equal(sqlRun.status, 200);
    assert.equal(sqlRun.data.output.exitCode, 0);
    assert.ok(sqlRun.data.output.table.rows.length >= 2, 'SQLite join must return real rows');

    const js1 = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-js1', language: 'javascript', code: 'const baseVal = 40;' },
    });
    assert.equal(js1.status, 200);
    const js2 = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: { cellId: 'cell-js2', language: 'javascript', code: 'console.log(baseVal + 2);' },
    });
    assert.equal(js2.status, 200);
    assert.equal(js2.data.output.stdout.trim(), '42', 'Node.js kernel must persist variables across cells');

    const tsRun = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: {
        cellId: 'cell-ts',
        language: 'typescript',
        code: 'const label: string = "TS_VERIFIED"; console.log(label);',
      },
    });
    assert.equal(tsRun.status, 200);
    assert.equal(tsRun.data.output.stdout.trim(), 'TS_VERIFIED');

    const cRun = await req('POST', `/api/notebooks/${nbId}/execute`, {
      token: 'student-token',
      body: {
        cellId: 'cell-c',
        language: 'c',
        code: '#include <stdio.h>\nint main(){ printf("C_GCC_OK\\n"); return 0; }',
      },
    });
    assert.equal(cRun.status, 200);
    assert.equal(cRun.data.output.stdout.trim(), 'C_GCC_OK');

    // 12. Real Backend Exercise Evaluation (Coding + MCQ)
    const exercises = wsRes.data.workspace.exercises as any[];
    const codingEx = exercises.find((e) => e.type === 'coding' || e.type === 'sql');
    assert.ok(codingEx, 'Must have a coding/SQL exercise');

    const wrongSub = await req('POST', `/api/exercises/${codingEx.id}/submit`, {
      token: 'student-token',
      body: { topicId: seededTopicId, code: 'print("wrong output")', language: codingEx.language },
    });
    assert.equal(wrongSub.status, 200);
    assert.equal(wrongSub.data.passed, false, 'Incorrect code must fail backend test cases');

    const rightSub = await req('POST', `/api/exercises/${codingEx.id}/submit`, {
      token: 'student-token',
      body: { topicId: seededTopicId, code: codingEx.solutionCode, language: codingEx.language },
    });
    assert.equal(rightSub.status, 200);
    assert.equal(rightSub.data.passed, true, `Reference solution must pass backend test cases: ${JSON.stringify(rightSub.data)}`);

    // 13. Progressive 14-Stage AI Teaching & Workspace Sync + Session Persistence
    const stage6Res = await req('POST', '/api/ai/teach', {
      token: 'student-token',
      body: {
        mode: 'teach_me',
        courseId: seededCourseId,
        topicId: seededTopicId,
        stageIndex: 6,
      },
    });
    assert.equal(stage6Res.status, 200);
    assert.equal(stage6Res.data.stageMeta.stage, 6);
    assert.equal(stage6Res.data.workspaceSync.recommendedMode, 'code_lab');

    const askRes = await req('POST', '/api/ai/ask', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        question: 'Why does variable reassignment not mutate an integer?',
      },
    });
    assert.equal(askRes.status, 200);
    assert.ok(askRes.data.reply.length > 10);

    const saveSess = await req('PUT', '/api/learning/session/test_sess_1', {
      token: 'student-token',
      body: {
        courseId: seededCourseId,
        topicId: seededTopicId,
        leftWidthPercent: 44,
        activeWorkspaceMode: 'diagram',
        currentTeachingStage: 6,
        completedStages: [1, 2, 3, 4, 5, 6],
        feed: [
          {
            id: 'msg-1',
            role: 'ai',
            title: 'Stage 1: Introduction',
            content: 'Saved stage 1 explanation',
            stageIndex: 1,
            timestamp: new Date().toISOString(),
          },
        ],
      },
    });
    assert.equal(saveSess.status, 200);
    const loadSess = await req('GET', '/api/learning/session/test_sess_1', { token: 'student-token' });
    assert.equal(loadSess.status, 200);
    assert.equal(loadSess.data.session.leftWidthPercent, 44);
    assert.equal(loadSess.data.session.currentTeachingStage, 6);
    assert.equal(loadSess.data.session.feed.length, 1, 'Session must persist and restore conversation feed');
    assert.equal(loadSess.data.session.feed[0].title, 'Stage 1: Introduction');

    // 14. AI Failure Categorization & Clean Retry Recovery
    setTestFailNextAiCalls(1);
    const failedAi = await req('POST', '/api/ai/teach', {
      token: 'student-token',
      body: {
        mode: 'teach_me',
        courseId: seededCourseId,
        topicId: seededTopicId,
        stageIndex: 2,
        bypassCache: true,
      },
    });
    assert.ok(failedAi.status >= 500, 'Simulated provider fault must return HTTP 5xx');
    assert.ok(failedAi.data.requestId, 'Failed AI response must include requestId');
    assert.ok(failedAi.data.errorCategory, 'Failed AI response must include errorCategory');
    assert.equal(failedAi.data.retryable, true, 'Transient AI failure must be marked retryable');

    const retriedAi = await req('POST', '/api/ai/teach', {
      token: 'student-token',
      body: {
        mode: 'teach_me',
        courseId: seededCourseId,
        topicId: seededTopicId,
        stageIndex: 2,
        bypassCache: true,
      },
    });
    assert.equal(retriedAi.status, 200, 'Retry after transient failure must succeed cleanly');
    assert.equal(retriedAi.data.stageMeta.stage, 2);

    // 15. Owner-Only AI Diagnostics RBAC (401 / 403 / 200, zero API keys leaked)
    const diagUnauth = await req('GET', '/api/admin/ai-diagnostics');
    assert.equal(diagUnauth.status, 401);
    const diagStudent = await req('GET', '/api/admin/ai-diagnostics', { token: 'student-token' });
    assert.equal(diagStudent.status, 403);
    const diagOwner = await req('GET', '/api/admin/ai-diagnostics', { token: 'owner-token' });
    assert.equal(diagOwner.status, 200);
    assert.equal(diagOwner.data.checks.backendReachable, true);
    assert.equal(diagOwner.data.checks.databasePersistence, true);
    assert.ok(Array.isArray(diagOwner.data.telemetry), 'Diagnostics must return telemetry list');
    assert.equal(
      JSON.stringify(diagOwner.data).includes('AIza'),
      false,
      'Diagnostics must never expose API keys'
    );

    // 16. 22-Chapter Python Programming Masterclass Idempotent Importer
    const impStudent = await req('POST', '/api/admin/import/python-masterclass', {
      token: 'student-token',
      body: { mode: 'published' },
    });
    assert.equal(impStudent.status, 403, 'Non-owner must not trigger curriculum import');

    const imp1 = await req('POST', '/api/admin/import/python-masterclass', {
      token: 'owner-token',
      body: { mode: 'published' },
    });
    assert.equal(imp1.status, 200, `Import failed: ${JSON.stringify(imp1.data)}`);
    assert.equal(imp1.data.created.chapters, 22, 'First import must create all 22 chapters');
    assert.equal(imp1.data.validation.allLinksValid, true);
    assert.equal(imp1.data.failed.length, 0);

    // Re-running import must be strictly idempotent (0 overwritten, 22 skipped)
    const imp2 = await req('POST', '/api/admin/import/python-masterclass', {
      token: 'owner-token',
      body: { mode: 'published' },
    });
    assert.equal(imp2.status, 200);
    assert.equal(imp2.data.created.chapters, 0, 'Second import must not duplicate chapters');
    assert.equal(imp2.data.skipped.chapters, 22, 'Second import must preserve all 22 chapters');

    // 17. Live Python Reference Center Runner
    const refRun = await req('POST', '/api/reference/run-python', {
      body: { code: 'import statistics\nprint("AVG:", statistics.mean([10, 20, 30]))' },
    });
    assert.equal(refRun.status, 200);
    assert.equal(refRun.data.exitCode, 0);
    assert.ok(refRun.data.stdout.includes('AVG: 20'), `Unexpected ref output: ${refRun.data.stdout}`);

    console.log('ALL 17 CURRICULUM + RAG + 14-STAGE AI + PYTHON MASTERCLASS + REFERENCE TESTS PASSED!');
  } finally {
    shutdownAllKernels();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
