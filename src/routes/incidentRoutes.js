import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { listIncidents } from '../services/incidentService.js';

const router = Router();

// All incident endpoints require a valid Admin or Engineer login.
router.use(authenticate);

router.get('/', async (_req, res, next) => {
  try {
    const incidents = await listIncidents();
    res.json({ incidents });
  } catch (error) {
    next(error);
  }
});

export default router;
