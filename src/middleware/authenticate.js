import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization || '';

    if (!authorization.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication token required'
      });
    }

    const token = authorization.slice(7);
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: 'Authentication is not configured'
      });
    }

    const payload = jwt.verify(token, secret);

    if (!payload.sub) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = await User.findById(payload.sub)
      .select('_id name email role active');

    if (!user || !user.active) {
      return res.status(401).json({
        message: 'Account is unavailable'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' ||
        error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        message: 'Invalid or expired token'
      });
    }

    next(error);
  }
}
