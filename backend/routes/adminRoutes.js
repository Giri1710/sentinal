
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const User = require('../models/User');

// All admin routes require login and Admin role
router.use(authenticate);
router.use(authorize('Admin'));

// GET ALL USERS
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-passwordHash')
      .sort({ createdAt: -1 });

    res.status(200).json({
      message: 'Users fetched successfully',
      users
    });
  } catch (error) {
    next(error);
  }
});

// CREATE NEW ENGINEER
router.post('/users', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email(),
      password: z.string().min(8).max(100)
    }).strict();

    const data = schema.parse(req.body);

    const email = data.email.toLowerCase();

    // Check whether email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email already registered'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 12);

    // Create Engineer account only
    const user = await User.create({
      name: data.name,
      email,
      passwordHash,
      role: 'Engineer'
    });

    res.status(201).json({
      message: 'Engineer account created successfully',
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

module.exports = router;
