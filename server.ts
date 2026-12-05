import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TARGET_API_URL = (
  process.env.VITE_API_URL ||
  process.env.API_VITE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.API_URL ||
  'https://painting-management-system-3.onrender.com'
).replace(/\/$/, '');

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  // Same-origin proxy to the NestJS backend configured in VITE_API_URL
  app.use('/backend', async (req: Request, res: Response) => {
    const suffix = req.url && req.url !== '/' ? req.url : '';
    const targetUrl = `${TARGET_API_URL}${suffix}`;

    const forwardHeaders: Record<string, string> = {
      Accept: 'application/json',
    };
    if (req.headers.authorization) {
      forwardHeaders.Authorization = req.headers.authorization;
    }

    const canHaveBody = req.method !== 'GET' && req.method !== 'HEAD';
    const hasJsonBody =
      canHaveBody &&
      req.headers['content-type']?.includes('application/json') &&
      req.headers['content-length'] !== '0' &&
      req.body !== undefined;

    if (hasJsonBody) {
      forwardHeaders['Content-Type'] = 'application/json';
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers: forwardHeaders,
        body: hasJsonBody ? JSON.stringify(req.body) : undefined,
        signal: AbortSignal.timeout(45000),
      });

      res.status(upstream.status);
      const contentType = upstream.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      if (upstream.status === 204) {
        res.end();
        return;
      }

      const text = await upstream.text();
      res.send(text);
    } catch (error) {
      const message =
        error instanceof Error && error.name === 'TimeoutError'
          ? 'Backend request timed out while the server was waking up. Please try again.'
          : 'Unable to reach the backend API server. Please try again shortly.';
      res.status(502).json({ message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' || !fs.existsSync(indexHtml)) {
        next();
        return;
      }
      res.sendFile(indexHtml);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CoatCraft server running on http://0.0.0.0:${PORT} -> API: ${TARGET_API_URL}`);
  });
}

startServer();
