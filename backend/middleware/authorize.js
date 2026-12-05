
module.exports = (...allowedRoles) => {
  return (req, res, next) => {

    // Check whether user is authenticated
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required'
      });
    }

    // Check user's role
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission.'
      });
    }

    // Permission granted
    next();
  };
};
