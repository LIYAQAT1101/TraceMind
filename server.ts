import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  handleDiagnose,
  handleHealth,
  handleTransferProblem,
  handleVerifyFeynman,
  handleVerifySolution,
} from './api/_lib/handlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  const result = handleHealth();
  res.status(result.status).json(result.body);
});

app.post('/api/diagnose', async (req: Request, res: Response) => {
  const result = await handleDiagnose(
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {},
  );
  res.status(result.status).json(result.body);
});

app.post('/api/verify-feynman', async (req: Request, res: Response) => {
  const result = await handleVerifyFeynman(
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {},
  );
  res.status(result.status).json(result.body);
});

app.post('/api/verify-solution', async (req: Request, res: Response) => {
  const result = await handleVerifySolution(
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {},
  );
  res.status(result.status).json(result.body);
});

app.post('/api/transfer-problem', async (req: Request, res: Response) => {
  const result = await handleTransferProblem(
    req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {},
  );
  res.status(result.status).json(result.body);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TraceMind server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TraceMind server:', err);
  process.exit(1);
});
