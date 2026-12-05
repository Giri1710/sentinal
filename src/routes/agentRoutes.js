
import { Router } from 'express';
import { z } from 'zod';
import { processSnapshot } from '../services/incidentPipeline.js';

const router = Router();

// Manual simulation schema
const demoSchema = z.object({
  service: z.string().min(1).max(100).default('notification-service'),
  cpu: z.number().min(0).max(100),
  memory: z.number().min(0).max(100).default(50),
  latencyMs: z.number().min(0).max(600000).default(0),
  availability: z.number().int().min(0).max(1).default(1)
});

// Actual host monitoring schema
const monitorSchema = z.object({
  service: z.string().min(1).max(100).default('sentinel-api')
});

// Existing demo endpoint
router.post('/run-demo', async (req, res, next) => {
  try {
    const parsed = demoSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid snapshot',
        details: parsed.error.flatten()
      });
    }

    const result = await processSnapshot(parsed.data);
    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
});

// New actual host monitoring endpoint
router.post('/monitor', async (req, res, next) => {
  try {
    const parsed = monitorSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid monitoring request',
        details: parsed.error.flatten()
      });
    }

    const result = await processSnapshot(parsed.data);
    return res.status(200).json(result);

  } catch (error) {
    next(error);
  }
});

export default router;
