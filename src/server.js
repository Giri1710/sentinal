
import express from 'express';
import cors from 'cors';

import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';

import healthRoutes from './routes/healthRoutes.js';
import metricsRoutes from './routes/metricsRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import agentRoutes from './routes/agentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import recoveryRoutes from './routes/recoveryRoutes.js';

import {
  startMonitoringScheduler,
  stopMonitoringScheduler
} from './services/monitoringScheduler.js';

const app = express();

app.use(cors({ origin: true }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({
    name: 'SENTINEL X',
    module: 'AI, Operations and Recovery',
    status: 'running'
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/recovery', recoveryRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path
  });
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({
      message: 'Invalid JSON request body'
    });
  }

  if (error.name === 'ZodError') {
    return res.status(400).json({
      message: 'Invalid request data',
      errors: error.issues
    });
  }

  console.error('[api-error]', error);

  return res.status(500).json({
    error: 'Internal server error'
  });
});

const server = app.listen(env.PORT, async () => {
  console.log(
    `[server] SENTINEL X API running at http://localhost:${env.PORT}`
  );

  try {
    await connectDatabase();
  } catch (error) {
    console.error(
      '[database] Could not connect to MongoDB:',
      error.message
    );

    console.error(
      '[database] Server remains available in demo mode.'
    );
  }

  startMonitoringScheduler(10000);
});

function shutdown(signal) {
  console.log(`[server] ${signal} received; shutting down.`);

  stopMonitoringScheduler();

  server.close(async () => {
    const mongoose = await import('mongoose');
    await mongoose.default.disconnect();

    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
