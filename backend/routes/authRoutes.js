
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');

const User = require('../models/User');
const authenticate = require('../middleware/authenticate');

// Public registration schema
// Extra fields like role are rejected.
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(100)
}).strict();

// Login validation
const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

// REGISTER - Public users can register only as Engineer
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    const email = data.email.toLowerCase();

    const exists = await User.findOne({ email });

    if (exists) {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await User.create({
      name: data.name,
      email,
      passwordHash,
      role: 'Engineer'
    });

    res.status(201).json({
      message: 'Engineer account registered successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    next(error);
  }
});

// LOGIN - Registered users only
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({
      email: email.toLowerCase()
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        message: 'Invalid email or password'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '8h'
      }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    next(error);
  }
});

// GET CURRENT LOGGED-IN USER
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select('name email role');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json({
      message: 'User details fetched successfully',
      user
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
