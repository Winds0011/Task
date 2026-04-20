import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { logger } from './utils/logger';

import authRoutes from './routes/auth';
import leadRoutes from './routes/leads';
import projectRoutes from './routes/projects';
import emailAccountRoutes from './routes/emailAccounts';
import campaignRoutes from './routes/campaigns';
import trackingRoutes from './routes/tracking';
import analyticsRoutes from './routes/analytics';
import emailLogRoutes from './routes/emailLogs';

const app = express();

// ── Security & middleware ──────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: env.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ── Rate limiting ──────────────────────────────────────────────────────────────
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true }));
app.use('/api', rateLimit({ windowMs: 1 * 60 * 1000, max: 300, standardHeaders: true }));

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/email-accounts', emailAccountRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/email-logs', emailLogRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/track', trackingRoutes);          // tracking pixel — no /api prefix for shorter URLs

app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date() }));

// ── 404 ────────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// ── Global error handler ───────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err.stack || err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

app.listen(env.port, () => {
  logger.info(`🚀 CRM API running on http://localhost:${env.port}`);
  logger.info(`   Environment: ${env.nodeEnv}`);
});

export default app;
