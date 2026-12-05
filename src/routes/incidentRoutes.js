import { Router } from 'express';
import { listIncidents } from '../services/incidentService.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const incidents = await listIncidents();

    res.json({ incidents });
  } catch (error) {
    next(error);
  }
});

export default router;