import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'sentinel-x-member1-api',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'demo-or-disconnected',
    timestamp: new Date().toISOString()
  });
});

export default router;
