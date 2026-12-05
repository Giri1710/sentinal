
const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function authenticate(req, res, next) {
  try {
    // 1. Check JWT secret configuration
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Authentication configuration error'
      });
    }

    // 2. Extract token from Authorization header
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required'
      });
    }

    const token = header.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        message: 'Token missing'
      });
    }

    // 3. Verify JWT signature and expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Validate token user ID
    if (!decoded.id) {
      return res.status(401).json({
        message: 'Invalid authentication token'
      });
    }

    // 5. Fetch current user and role from database
    const user = await User.findById(decoded.id)
      .select('_id name email role');

    if (!user) {
      return res.status(401).json({
        message: 'User account not found'
      });
    }

    // 6. Attach verified database user to request
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError' ||
        error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Invalid or expired token'
      });
    }

    next(error);
  }
};
