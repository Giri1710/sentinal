
const router = require('express').Router();

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const Incident = require('../models/Incident');

// Authentication required for all incident routes
router.use(authenticate);

// Admin and Engineer can view incidents
router.get(
  '/',
  authorize('Admin', 'Engineer'),
  async (_req, res, next) => {
    try {
      const incidents = await Incident.find()
        .sort({ createdAt: -1 })
        .limit(100);

      res.json({
        message: 'Incidents fetched successfully',
        incidents
      });

    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
