import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { getDb, getDatasetStatus } from './database/db.ts';
import { seedDemoCatalogIfEmpty } from './database/demo-catalog.ts';
import { importOfficialDataset } from './database/import-dataset.ts';
import { createApiRouter } from './backend/routes.ts';
import { handleMcpRequest } from './mcp-server/server.ts';
import { startOrderSimulator, stopOrderSimulator } from './backend/simulator.ts';
import { logInfo } from './backend/logger.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const db = getDb();
  let status = getDatasetStatus(db);
  const officialRestaurantsPath = path.resolve(process.cwd(), './dataset/restaurants.json');
  if (!status.officialDatasetImported && fs.existsSync(officialRestaurantsPath)) {
    const result = importOfficialDataset();
    logInfo('database', result.message);
  } else {
    seedDemoCatalogIfEmpty(db);
  }
  status = getDatasetStatus(db);
  logInfo('database', `SQLite initialized (${status.source}: ${status.restaurantsCount} restaurants, ${status.dishesCount} dishes, ${status.intentsCount} intents)`);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Mount Official MCP Streamable HTTP endpoint exactly at /mcp
  app.all('/mcp', (req, res) => {
    void handleMcpRequest(req, res);
  });

  // Mount REST API
  app.use('/api', createApiRouter());

  // Serve Vite middleware in development or built dist/ in production
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  startOrderSimulator();

  const server = app.listen(PORT, '0.0.0.0', () => {
    logInfo('server', `Twiggy Genie running on http://0.0.0.0:${PORT}`);
    logInfo('server', `MCP Streamable HTTP endpoint active at http://0.0.0.0:${PORT}/mcp`);
  });

  const shutdown = () => {
    stopOrderSimulator();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
