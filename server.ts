import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { getDb } from './server/db.ts';
import { recoverStuckSyncJobs, scheduleBackgroundSync } from './server/knowledge.ts';
import { importPythonMasterclassCurriculum } from './server/python-curriculum.ts';
import { importJavaMasterclassCurriculum } from './server/java-curriculum.ts';
import { importSqlMasterclassCurriculum } from './server/sql-curriculum.ts';
import { importCppMasterclassCurriculum } from './server/cpp-curriculum.ts';
import { importHtmlMasterclassCurriculum } from './server/html-curriculum.ts';
import { importCssMasterclassCurriculum } from './server/css-curriculum.ts';
import { createApiRouter } from './server/routes.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'kestrel-api' });
  });

  app.use('/api', createApiRouter());
  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();

  // Initialize persistent curriculum database, ensure Python/Java/SQL Masterclasses are present idempotently, and kick off background RAG sync
  await getDb();
  await importPythonMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await importJavaMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await importSqlMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await importCppMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await importHtmlMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await importCssMasterclassCurriculum({
    mode: 'published',
    actorEmail: 'system-boot',
    triggerSync: false,
  });
  await recoverStuckSyncJobs();
  scheduleBackgroundSync(400);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const srcAssetsPath = path.resolve(__dirname, 'src', 'assets');
    app.use('/src/assets', express.static(srcAssetsPath));
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kestrel server running on http://0.0.0.0:${PORT}`);
  });
}

// Only start HTTP listener when executed directly (not imported by automated tests)
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer();
}
