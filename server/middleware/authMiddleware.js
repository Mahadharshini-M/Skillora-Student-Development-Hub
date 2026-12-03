const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const { getDbStatus } = require('../config/db');

/**
 * JWT Authentication Middleware
 * Validates 'Authorization: Bearer <token>' header
 * Attaches decoded user to req.user
 */
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authentication token provided.',
      });
    }

    const secret = process.env.JWT_SECRET;
    if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 16)) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error.',
      });
    }
    const resolvedSecret = secret || 'skillora_default_jwt_secret_key';

    jwt.verify(token, resolvedSecret, async (err, decoded) => {
      if (err) {
        const isExpired = err.name === 'TokenExpiredError';
        return res.status(401).json({
          success: false,
          message: isExpired
            ? 'Session expired. Please log in again.'
            : 'Invalid authentication token.',
          expired: isExpired,
        });
      }

      // Check database readiness
      const dbStatus = getDbStatus();
      if (!dbStatus.connected) {
        return res.status(503).json({
          success: false,
          message: 'Database service is currently unavailable.',
        });
      }

      // Verify user still exists in database
      const user = await UserModel.findById(decoded.id);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User account no longer exists.',
        });
      }

      // Attach authenticated student to request
      req.user = user;
      next();
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticateToken,
};
