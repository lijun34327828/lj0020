import express from 'express';
import cors from 'cors';
import path from 'node:path';

import { generalLimiter, uploadLimiter, processLimiter } from './middleware/rateLimiter.js';
import { upload } from './middleware/upload.js';
import {
  uploadChunk,
  preview,
  processRequest,
  download,
  getSession,
  deleteSession,
  getConfig,
} from './controllers/fileController.js';
import { startCleanupScheduler } from './services/cleanupService.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(generalLimiter);

startCleanupScheduler();

app.get('/api/config', getConfig);

app.post('/api/upload/chunk', uploadLimiter, upload.single('chunk'), uploadChunk);

app.post('/api/preview', preview);

app.post('/api/process', processLimiter, processRequest);

app.get('/api/download/:sessionId/:downloadId', download);

app.get('/api/session/:sessionId', getSession);

app.delete('/api/session/:sessionId', deleteSession);

app.get('/api/health', (_req, res) => {
  res.json({ success: true, status: 'ok', timestamp: Date.now() });
});

app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not Found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

export default app;
