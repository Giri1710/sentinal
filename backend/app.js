
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const recoveryRoutes = require('./routes/recoveryRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
// Allow frontend development ports

const allowedOrigins = [
  'http://localhost:5177',
  'http://localhost:5176',
  'http://localhost:5174',
  'http://localhost:5173'
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests without an origin (Postman, health checks)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parse JSON requests
app.use(express.json({ limit: '100kb' }));

// Rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false
}));

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'sentinel-x-member2'
  });
});

// Authentication routes
app.use('/api/auth', authRoutes);

// Recovery routes
app.use('/api/recovery', recoveryRoutes);

// Incident routes
app.use('/api/incidents', incidentRoutes);

// Admin routes
app.use('/api/admin', adminRoutes);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.message);

  if (err.name === 'ZodError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.issues
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: 'This record already exists'
    });
  }

  res.status(err.status || 500).json({
    message: err.status && err.status < 500
      ? err.message
      : 'Internal server error'
  });
});

module.exports = app;
