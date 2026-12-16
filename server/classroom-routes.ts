import express, { type Response } from 'express';
import {
  attachOptionalAuth,
  requireAuthenticated,
  type AuthenticatedRequest,
} from './auth.ts';
import { executeSql, generateId, getDb, persistDatabase, queryOne } from './db.ts';
import { AiTeachingError, runAiTeachingAgent } from './ai-agent.ts';
import { isDedicatedTutorialKey, type TutorialKey } from './knowledge.ts';
import {
  evaluateClassroomExerciseSubmission,
  getTopicWorkspaceConfig,
  getUserTopicExerciseSubmissions,
} from './classroom.ts';
import { generateTopicVisualSvg } from './topic-visual-svg.ts';
import {
  deleteSessionFile,
  executeNotebookCode,
  getRuntimeCapabilities,
  listSessionFiles,
  readSessionFile,
  restartNotebookKernel,
  stopNotebookKernel,
  writeSessionFile,
} from './runtime.ts';
import type {
  LearningSessionState,
  NotebookCell,
  NotebookLanguage,
  NotebookRecord,
  WorkspaceMode,
} from './classroom-types.ts';

const VALID_MODES: WorkspaceMode[] = [
  'visual',
  'video',
  'diagram',
  'code_lab',
  'exercises',
  'results',
];

const VALID_LANGS: NotebookLanguage[] = [
  'python',
  'sql',
  'javascript',
  'typescript',
  'c',
  'cpp',
  'java',
  'go',
  'r',
  'rust',
  'html',
  'css',
];

function cleanStr(val: unknown, maxLen = 400, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function safeJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getEffectiveUserId(req: AuthenticatedRequest): string {
  if (req.authUser?.uid) return req.authUser.uid;
  const headerGuest = req.headers['x-kestrel-guest-id'];
  if (typeof headerGuest === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(headerGuest)) {
    return `guest_${headerGuest}`;
  }
  return 'guest_default';
}

function mapNotebookRow(row: Record<string, unknown>): NotebookRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    courseId: String(row.course_id),
    topicId: String(row.topic_id),
    subtopicId: row.subtopic_id ? String(row.subtopic_id) : null,
    title: String(row.title),
    language: (VALID_LANGS.includes(row.language as NotebookLanguage)
      ? row.language
      : 'python') as NotebookLanguage,
    cells: safeJson<NotebookCell[]>(row.cells_json, []),
    executionHistory: safeJson<NotebookRecord['executionHistory']>(
      row.execution_history_json,
      []
    ),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function assertNotebookAccess(
  notebook: Record<string, unknown> | null,
  userId: string
): notebook is Record<string, unknown> {
  if (!notebook) return false;
  return String(notebook.user_id) === userId;
}

export function createClassroomRouter(): express.Router {
  const router = express.Router();

  // =========================================================================
  // 1. REAL RUNTIME CAPABILITIES
  // =========================================================================
  router.get('/runtimes', (_req, res: Response) => {
    res.json({ runtimes: getRuntimeCapabilities() });
  });

  // =========================================================================
  // 2. LEARNING SESSION PERSISTENCE
  // =========================================================================
  router.get(
    '/learning/session/:id',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const sessionId = cleanStr(req.params.id, 128);
        const scopedId = `${userId}::${sessionId}`;
        const row =
          queryOne<Record<string, unknown>>(
            db,
            `SELECT * FROM learning_sessions WHERE id = ? AND user_id = ?`,
            [scopedId, userId]
          ) ||
          queryOne<Record<string, unknown>>(
            db,
            `SELECT * FROM learning_sessions WHERE id = ? AND user_id = ?`,
            [sessionId, userId]
          );
        if (!row) {
          res.json({ session: null });
          return;
        }
        const session: LearningSessionState = {
          id: sessionId,
          userId: String(row.user_id),
          courseId: String(row.course_id),
          topicId: String(row.topic_id),
          subtopicId: row.subtopic_id ? String(row.subtopic_id) : null,
          leftWidthPercent: Number(row.left_width_percent || 40),
          leftCollapsed: Number(row.left_collapsed) === 1,
          activeWorkspaceMode: (VALID_MODES.includes(row.active_workspace_mode as WorkspaceMode)
            ? row.active_workspace_mode
            : 'visual') as WorkspaceMode,
          currentTeachingStage: Number(row.current_teaching_stage || 1),
          completedStages: safeJson<number[]>(row.completed_stages_json, []),
          paused: Number(row.paused) === 1,
          languageStyle: (row.language_style || 'standard') as LearningSessionState['languageStyle'],
          level: (row.level || 'beginner') as LearningSessionState['level'],
          feed: safeJson<LearningSessionState['feed']>(row.feed_json, []),
          updatedAt: String(row.updated_at),
        };
        res.json({ session });
      } catch (err) {
        console.error('GET /api/learning/session/:id error:', err);
        res.status(500).json({ error: 'Unable to load learning session.' });
      }
    }
  );

  router.put(
    '/learning/session/:id',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const sessionId = cleanStr(req.params.id, 128);
        const scopedId = `${userId}::${sessionId}`;
        const body = req.body ?? {};
        const courseId = cleanStr(body.courseId, 128, 'general');
        const topicId = cleanStr(body.topicId, 128, 'general');
        const subtopicId = cleanStr(body.subtopicId, 128) || null;
        const leftWidthPercent = Math.max(24, Math.min(60, Math.round(Number(body.leftWidthPercent) || 40)));
        const leftCollapsed = body.leftCollapsed ? 1 : 0;
        const activeWorkspaceMode: WorkspaceMode = VALID_MODES.includes(body.activeWorkspaceMode)
          ? body.activeWorkspaceMode
          : 'visual';
        const currentTeachingStage = Math.max(
          1,
          Math.min(14, Math.round(Number(body.currentTeachingStage) || 1))
        );
        const completedStages = Array.isArray(body.completedStages)
          ? [...new Set(body.completedStages.map(Number).filter((n: number) => n >= 1 && n <= 14))]
          : [];
        const paused = body.paused ? 1 : 0;
        const languageStyle =
          body.languageStyle === 'simple_english' || body.languageStyle === 'telugu_english'
            ? body.languageStyle
            : 'standard';
        const level =
          body.level === 'intermediate' || body.level === 'advanced' ? body.level : 'beginner';
        const feed = Array.isArray(body.feed) ? body.feed.slice(-40) : undefined;
        const now = new Date().toISOString();

        const existingRow = queryOne<{ feed_json: string }>(
          db,
          `SELECT feed_json FROM learning_sessions WHERE id = ? AND user_id = ?`,
          [scopedId, userId]
        );
        const feedJson =
          feed !== undefined
            ? JSON.stringify(feed)
            : existingRow?.feed_json || '[]';

        executeSql(
          db,
          `INSERT INTO learning_sessions (
            id, user_id, course_id, topic_id, subtopic_id, left_width_percent, left_collapsed,
            active_workspace_mode, current_teaching_stage, completed_stages_json, paused,
            language_style, level, feed_json, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            course_id = excluded.course_id,
            topic_id = excluded.topic_id,
            subtopic_id = excluded.subtopic_id,
            left_width_percent = excluded.left_width_percent,
            left_collapsed = excluded.left_collapsed,
            active_workspace_mode = excluded.active_workspace_mode,
            current_teaching_stage = excluded.current_teaching_stage,
            completed_stages_json = excluded.completed_stages_json,
            paused = excluded.paused,
            language_style = excluded.language_style,
            level = excluded.level,
            feed_json = excluded.feed_json,
            updated_at = excluded.updated_at`,
          [
            scopedId,
            userId,
            courseId,
            topicId,
            subtopicId,
            leftWidthPercent,
            leftCollapsed,
            activeWorkspaceMode,
            currentTeachingStage,
            JSON.stringify(completedStages),
            paused,
            languageStyle,
            level,
            feedJson,
            now,
          ]
        );
        persistDatabase();
        res.json({ ok: true, id: sessionId, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/learning/session/:id error:', err);
        res.status(500).json({ error: 'Unable to save learning session.' });
      }
    }
  );

  // =========================================================================
  // 3. TOPIC-AWARE WORKSPACE, VISUALS & EXERCISES ENDPOINTS
  // =========================================================================
  router.get('/learning/topic/:id/workspace', async (req, res: Response) => {
    try {
      const topicId = cleanStr(req.params.id, 128);
      const subtopicId = cleanStr(req.query.subtopicId, 128) || null;
      const workspace = await getTopicWorkspaceConfig(topicId, subtopicId);
      if (!workspace) {
        res.status(404).json({ error: 'Topic workspace not found.' });
        return;
      }
      res.json({ workspace, runtimes: getRuntimeCapabilities() });
    } catch (err) {
      console.error('GET /api/learning/topic/:id/workspace error:', err);
      res.status(500).json({ error: 'Unable to load topic workspace.' });
    }
  });

  router.get('/learning/topic/:id/visuals', async (req, res: Response) => {
    try {
      const topicId = cleanStr(req.params.id, 128);
      const subtopicId = cleanStr(req.query.subtopicId, 128) || null;
      const workspace = await getTopicWorkspaceConfig(topicId, subtopicId);
      if (!workspace) {
        res.status(404).json({ error: 'Topic visuals not found.' });
        return;
      }
      res.json({
        visuals: workspace.visuals,
        videos: workspace.videos,
        diagram: workspace.diagram,
      });
    } catch (err) {
      console.error('GET /api/learning/topic/:id/visuals error:', err);
      res.status(500).json({ error: 'Unable to load topic visuals.' });
    }
  });

  router.get('/learning/topic/:id/visual.svg', async (req, res: Response) => {
    try {
      const topicId = cleanStr(req.params.id, 128);
      const subtopicId = cleanStr(req.query.subtopicId, 128) || null;
      const svg = await generateTopicVisualSvg(topicId, subtopicId);
      if (!svg) {
        res.status(404).type('text/plain').send('Topic visual not found');
        return;
      }
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(svg);
    } catch (err) {
      console.error('GET /api/learning/topic/:id/visual.svg error:', err);
      res.status(500).type('text/plain').send('Unable to render topic visual');
    }
  });

  router.get(
    '/learning/topic/:id/exercises',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const topicId = cleanStr(req.params.id, 128);
        const subtopicId = cleanStr(req.query.subtopicId, 128) || null;
        const workspace = await getTopicWorkspaceConfig(topicId, subtopicId);
        if (!workspace) {
          res.status(404).json({ error: 'Topic exercises not found.' });
          return;
        }
        const userId = getEffectiveUserId(req);
        const submissions = await getUserTopicExerciseSubmissions(userId, workspace.topicId);
        res.json({ exercises: workspace.exercises, submissions });
      } catch (err) {
        console.error('GET /api/learning/topic/:id/exercises error:', err);
        res.status(500).json({ error: 'Unable to load topic exercises.' });
      }
    }
  );

  // =========================================================================
  // 4. CONTEXTUAL AI ASK ENDPOINT (/api/tutorials/:tutorial/ask & /api/ai/ask)
  // =========================================================================
  const handleAiAsk = async (
    req: AuthenticatedRequest,
    res: Response,
    forcedTutorial?: TutorialKey
  ) => {
    try {
      const body = req.body ?? {};
      const question = cleanStr(body.question || body.message || body.userMessage, 4000);
      if (!question) {
        res.status(400).json({ error: 'Please provide a question for the AI Teacher.' });
        return;
      }
      const result = await runAiTeachingAgent({
        tutorial: forcedTutorial,
        userId: req.authUser?.uid || getEffectiveUserId(req),
        sessionId: cleanStr(body.sessionId, 128) || undefined,
        courseId: cleanStr(body.courseId, 128) || undefined,
        courseTitle: cleanStr(body.courseTitle, 200) || undefined,
        chapterId: cleanStr(body.chapterId, 128) || undefined,
        topicId: cleanStr(body.topicId, 128) || undefined,
        topicTitle: cleanStr(body.topicTitle, 200) || undefined,
        topicSummary: cleanStr(body.topicSummary, 600) || undefined,
        topicDescription: cleanStr(body.topicDescription, 3500) || undefined,
        subtopicId: cleanStr(body.subtopicId, 128) || undefined,
        mode: body.mode || 'ask_anything',
        languageStyle: body.languageStyle,
        level: body.level,
        userMessage: question,
        studentCode: cleanStr(body.studentCode, 8000) || undefined,
        consoleError: cleanStr(body.consoleError, 2000) || undefined,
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
      console.error('POST ask error:', err);
      res.status(500).json({
        error: 'Unable to reach AI Teacher right now.',
        errorCategory: 'backend_unavailable',
        retryable: true,
      });
    }
  };

  router.post(
    '/tutorials/:tutorial/ask',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const raw = cleanStr(req.params.tutorial, 32).toLowerCase();
      if (!isDedicatedTutorialKey(raw)) {
        res.status(400).json({
          error: `Unsupported tutorial API "${raw}". Use python, java, sql, cpp, html, or css.`,
          errorCategory: 'invalid_request',
          retryable: false,
        });
        return;
      }
      await handleAiAsk(req, res, raw);
    }
  );

  router.post(
    '/ai/ask',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      await handleAiAsk(req, res);
    }
  );

  // =========================================================================
  // 5. PERSISTENT NOTEBOOK CRUD & REAL EXECUTION ENDPOINTS
  // =========================================================================
  router.post(
    '/notebooks',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const body = req.body ?? {};
        const courseId = cleanStr(body.courseId, 128, 'general');
        const topicId = cleanStr(body.topicId, 128, 'general');
        const subtopicId = cleanStr(body.subtopicId, 128) || null;
        const forceNew = Boolean(body.forceNew);

        if (!forceNew && topicId !== 'general') {
          const existing = queryOne<Record<string, unknown>>(
            db,
            `SELECT * FROM notebooks WHERE user_id = ? AND topic_id = ? ORDER BY updated_at DESC LIMIT 1`,
            [userId, topicId]
          );
          if (existing) {
            const nb = mapNotebookRow(existing);
            const isLegacyPlaceholder =
              nb.cells.length === 1 &&
              nb.cells[0]?.id === 'cell-1' &&
              nb.cells[0]?.content?.includes('print("Ready:", x)');
            if (isLegacyPlaceholder && Array.isArray(body.cells) && body.cells.length > 0) {
              const upgradedLang: NotebookLanguage = VALID_LANGS.includes(body.language)
                ? body.language
                : nb.language;
              const upgradedTitle = cleanStr(body.title, 180, nb.title);
              const upgradedCells = body.cells.slice(0, 60) as NotebookCell[];
              const now = new Date().toISOString();
              executeSql(
                db,
                `UPDATE notebooks SET title = ?, language = ?, cells_json = ?, updated_at = ? WHERE id = ?`,
                [upgradedTitle, upgradedLang, JSON.stringify(upgradedCells), now, nb.id]
              );
              persistDatabase();
              res.json({
                notebook: {
                  ...nb,
                  title: upgradedTitle,
                  language: upgradedLang,
                  cells: upgradedCells,
                  updatedAt: now,
                },
                files: listSessionFiles(nb.id),
                restored: true,
              });
              return;
            }
            res.json({
              notebook: nb,
              files: listSessionFiles(nb.id),
              restored: true,
            });
            return;
          }
        }

        const workspace = topicId !== 'general' ? await getTopicWorkspaceConfig(topicId, subtopicId) : null;
        const language: NotebookLanguage = VALID_LANGS.includes(body.language)
          ? body.language
          : workspace?.language || 'python';
        const title = cleanStr(
          body.title,
          180,
          workspace ? `${workspace.topicTitle} Notebook` : 'Interactive Notebook'
        );
        const cells: NotebookCell[] =
          Array.isArray(body.cells) && body.cells.length > 0
            ? body.cells.slice(0, 60)
            : workspace?.starterCells || [
                {
                  id: 'cell-1',
                  type: 'code',
                  title: 'Cell 1',
                  language,
                  content:
                    language === 'python'
                      ? 'x = 100\nprint("Ready:", x)'
                      : language === 'sql'
                      ? 'SELECT * FROM customers LIMIT 5;'
                      : 'const x = 100;\nconsole.log("Ready:", x);',
                },
              ];

        const id = generateId('nb');
        const now = new Date().toISOString();
        executeSql(
          db,
          `INSERT INTO notebooks (
            id, user_id, course_id, topic_id, subtopic_id, title, language,
            cells_json, execution_history_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`,
          [
            id,
            userId,
            courseId,
            topicId,
            subtopicId,
            title,
            language,
            JSON.stringify(cells),
            now,
            now,
          ]
        );
        persistDatabase();

        const created: NotebookRecord = {
          id,
          userId,
          courseId,
          topicId,
          subtopicId,
          title,
          language,
          cells,
          executionHistory: [],
          createdAt: now,
          updatedAt: now,
        };
        res.status(201).json({
          notebook: created,
          files: listSessionFiles(id),
          restored: false,
        });
      } catch (err) {
        console.error('POST /api/notebooks error:', err);
        res.status(500).json({ error: 'Unable to initialize notebook.' });
      }
    }
  );

  router.put(
    '/notebooks/:id',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        const body = req.body ?? {};
        const title = cleanStr(body.title, 180, String(existing.title));
        const language: NotebookLanguage = VALID_LANGS.includes(body.language)
          ? body.language
          : (String(existing.language) as NotebookLanguage);
        const cells = Array.isArray(body.cells)
          ? body.cells.slice(0, 60)
          : safeJson<NotebookCell[]>(existing.cells_json, []);
        const now = new Date().toISOString();

        executeSql(
          db,
          `UPDATE notebooks SET title = ?, language = ?, cells_json = ?, updated_at = ? WHERE id = ?`,
          [title, language, JSON.stringify(cells), now, nbId]
        );
        persistDatabase();
        res.json({ ok: true, id: nbId, updatedAt: now });
      } catch (err) {
        console.error('PUT /api/notebooks/:id error:', err);
        res.status(500).json({ error: 'Unable to save notebook.' });
      }
    }
  );

  router.post(
    '/notebooks/:id/execute',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }

        const nb = mapNotebookRow(existing);
        const body = req.body ?? {};
        const cellId = cleanStr(body.cellId, 128);
        const language: NotebookLanguage = VALID_LANGS.includes(body.language)
          ? body.language
          : nb.language;
        const code = typeof body.code === 'string' ? body.code : '';
        if (code.length > 40000) {
          res.status(400).json({ error: 'Code cell exceeds maximum allowed length.' });
          return;
        }

        const output = await executeNotebookCode({
          sessionId: nb.id,
          language,
          code,
        });

        const updatedCells = nb.cells.map((cell) =>
          cell.id === cellId
            ? {
                ...cell,
                content: code,
                language,
                executionCount: output.executionCount,
                output,
              }
            : cell
        );

        const historyEntry = {
          cellId: cellId || 'ad-hoc',
          executionCount: output.executionCount,
          status: (output.exitCode === 0 && !output.stderr.trim() ? 'ok' : 'error') as 'ok' | 'error',
          durationMs: output.executionTimeMs,
          timestamp: output.timestamp,
          preview: (output.stderr || output.stdout || output.resultValue || 'Executed').slice(0, 140),
        };
        const updatedHistory = [historyEntry, ...nb.executionHistory].slice(0, 40);
        const now = new Date().toISOString();

        executeSql(
          db,
          `UPDATE notebooks SET language = ?, cells_json = ?, execution_history_json = ?, updated_at = ? WHERE id = ?`,
          [language, JSON.stringify(updatedCells), JSON.stringify(updatedHistory), now, nb.id]
        );
        persistDatabase();

        res.json({
          cellId,
          output,
          executionHistory: updatedHistory,
          files: listSessionFiles(nb.id),
        });
      } catch (err) {
        console.error('POST /api/notebooks/:id/execute error:', err);
        res.status(500).json({ error: 'Unable to execute notebook cell.' });
      }
    }
  );

  router.post(
    '/notebooks/:id/execute-all',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }

        const nb = mapNotebookRow(existing);
        const body = req.body ?? {};
        const incomingCells: NotebookCell[] = Array.isArray(body.cells) ? body.cells : nb.cells;
        const language: NotebookLanguage = VALID_LANGS.includes(body.language)
          ? body.language
          : nb.language;

        const updatedCells: NotebookCell[] = [];
        const newHistoryEntries: NotebookRecord['executionHistory'] = [];

        for (const cell of incomingCells) {
          if (cell.type !== 'code') {
            updatedCells.push(cell);
            continue;
          }
          const cellLang = VALID_LANGS.includes(cell.language as NotebookLanguage)
            ? (cell.language as NotebookLanguage)
            : language;
          const output = await executeNotebookCode({
            sessionId: nb.id,
            language: cellLang,
            code: cell.content || '',
          });
          updatedCells.push({
            ...cell,
            language: cellLang,
            executionCount: output.executionCount,
            output,
          });
          newHistoryEntries.unshift({
            cellId: cell.id,
            executionCount: output.executionCount,
            status: output.exitCode === 0 && !output.stderr.trim() ? 'ok' : 'error',
            durationMs: output.executionTimeMs,
            timestamp: output.timestamp,
            preview: (output.stderr || output.stdout || output.resultValue || 'Executed').slice(0, 140),
          });
          if (output.exitCode !== 0) {
            // Stop executing subsequent cells on runtime error (like Jupyter Run All)
            const remainingIdx = incomingCells.indexOf(cell) + 1;
            updatedCells.push(...incomingCells.slice(remainingIdx));
            break;
          }
        }

        const updatedHistory = [...newHistoryEntries, ...nb.executionHistory].slice(0, 40);
        const now = new Date().toISOString();
        executeSql(
          db,
          `UPDATE notebooks SET language = ?, cells_json = ?, execution_history_json = ?, updated_at = ? WHERE id = ?`,
          [language, JSON.stringify(updatedCells), JSON.stringify(updatedHistory), now, nb.id]
        );
        persistDatabase();

        res.json({
          cells: updatedCells,
          executionHistory: updatedHistory,
          files: listSessionFiles(nb.id),
        });
      } catch (err) {
        console.error('POST /api/notebooks/:id/execute-all error:', err);
        res.status(500).json({ error: 'Unable to execute all notebook cells.' });
      }
    }
  );

  router.post(
    '/notebooks/:id/stop',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        stopNotebookKernel(nbId);
        res.json({ ok: true, status: 'stopped' });
      } catch (err) {
        console.error('POST /api/notebooks/:id/stop error:', err);
        res.status(500).json({ error: 'Unable to stop runtime kernel.' });
      }
    }
  );

  router.post(
    '/notebooks/:id/restart',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        restartNotebookKernel(nbId);
        const nb = mapNotebookRow(existing);
        const clearedCells = nb.cells.map((c) =>
          c.type === 'code' ? { ...c, executionCount: null, output: null } : c
        );
        const now = new Date().toISOString();
        executeSql(
          db,
          `UPDATE notebooks SET cells_json = ?, updated_at = ? WHERE id = ?`,
          [JSON.stringify(clearedCells), now, nbId]
        );
        persistDatabase();
        res.json({ ok: true, status: 'restarted', cells: clearedCells });
      } catch (err) {
        console.error('POST /api/notebooks/:id/restart error:', err);
        res.status(500).json({ error: 'Unable to restart runtime kernel.' });
      }
    }
  );

  router.get(
    '/notebooks/:id/output',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        const nb = mapNotebookRow(existing);
        res.json({
          notebookId: nb.id,
          outputs: nb.cells
            .filter((c) => c.type === 'code')
            .map((c) => ({
              cellId: c.id,
              executionCount: c.executionCount ?? null,
              output: c.output ?? null,
            })),
          executionHistory: nb.executionHistory,
        });
      } catch (err) {
        console.error('GET /api/notebooks/:id/output error:', err);
        res.status(500).json({ error: 'Unable to fetch notebook outputs.' });
      }
    }
  );

  // Confined Per-Session File Explorer endpoints
  router.get(
    '/notebooks/:id/files',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        res.json({ files: listSessionFiles(nbId) });
      } catch (err) {
        res.status(500).json({ error: 'Unable to list session files.' });
      }
    }
  );

  router.post(
    '/notebooks/:id/files',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        const name = cleanStr(req.body?.name, 80);
        const content = typeof req.body?.content === 'string' ? req.body.content : '';
        const entry = writeSessionFile(nbId, name, content);
        res.status(201).json({ file: entry, files: listSessionFiles(nbId) });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to upload file.' });
      }
    }
  );

  router.get(
    '/notebooks/:id/files/:name',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        const content = readSessionFile(nbId, cleanStr(req.params.name, 80));
        res.json({ name: req.params.name, content });
      } catch (err) {
        res.status(404).json({ error: err instanceof Error ? err.message : 'File not found.' });
      }
    }
  );

  router.delete(
    '/notebooks/:id/files/:name',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const db = await getDb();
        const userId = getEffectiveUserId(req);
        const nbId = cleanStr(req.params.id, 128);
        const existing = queryOne<Record<string, unknown>>(
          db,
          `SELECT * FROM notebooks WHERE id = ?`,
          [nbId]
        );
        if (!assertNotebookAccess(existing, userId)) {
          res.status(existing ? 403 : 404).json({ error: 'Notebook not accessible.' });
          return;
        }
        deleteSessionFile(nbId, cleanStr(req.params.name, 80));
        res.json({ ok: true, files: listSessionFiles(nbId) });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to delete file.' });
      }
    }
  );

  // =========================================================================
  // 6. REAL BACKEND EXERCISE SUBMISSION & GRADING
  // =========================================================================
  router.post(
    '/exercises/:id/submit',
    attachOptionalAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const exerciseId = cleanStr(req.params.id, 128);
        const body = req.body ?? {};
        const topicId = cleanStr(body.topicId, 128);
        if (!topicId) {
          res.status(400).json({ error: 'topicId is required to evaluate exercise submission.' });
          return;
        }
        const userId = getEffectiveUserId(req);
        const result = await evaluateClassroomExerciseSubmission({
          userId,
          topicId,
          exerciseId,
          code: typeof body.code === 'string' ? body.code : undefined,
          language: VALID_LANGS.includes(body.language) ? body.language : undefined,
          selectedOptionIndex:
            typeof body.selectedOptionIndex === 'number' ? body.selectedOptionIndex : undefined,
          blankAnswers: Array.isArray(body.blankAnswers) ? body.blankAnswers : undefined,
          orderedLines: Array.isArray(body.orderedLines) ? body.orderedLines : undefined,
        });
        res.json(result);
      } catch (err) {
        console.error('POST /api/exercises/:id/submit error:', err);
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to evaluate exercise.',
        });
      }
    }
  );

  // Authenticated quick check endpoint for student exercise submission history
  router.get(
    '/exercises/topic/:topicId/history',
    requireAuthenticated,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const submissions = await getUserTopicExerciseSubmissions(
          req.authUser!.uid,
          cleanStr(req.params.topicId, 128)
        );
        res.json({ submissions });
      } catch {
        res.status(500).json({ error: 'Unable to fetch exercise history.' });
      }
    }
  );

  return router;
}
