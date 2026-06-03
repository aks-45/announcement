import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { announcementsRouter } from './routes/announcements.js';
import { settingsRouter } from './routes/settings.js';
import { serviceRouter } from './routes/service.js';
import { errorHandler, notFound } from './utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.set('trust proxy', config.nodeEnv === 'production');
  app.use(helmet());
  app.use(compression());
  app.use(morgan('combined'));
  app.use(express.json({ limit: '64kb' }));
  app.use(cookieParser());
  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(rateLimit({ windowMs: 60 * 1000, limit: 120 }));

  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);
  app.use('/api/announcements', announcementsRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/service', serviceRouter);

  if (config.nodeEnv === 'production') {
    const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
    app.use(express.static(frontendDist));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
