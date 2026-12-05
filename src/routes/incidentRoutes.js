import { Router } from 'express';
import { listIncidents } from '../services/incidentService.js';

const router = Router();

const routerInstance = Router();
routerInstance.get('/', async (_req, res, next) => {
  try {
    res.json({ incidents: await listIncidents() });
  } catch (error) {
    next(error);
  }
});

export default routerInstance;
