const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const { getMongoStatus } = require('../config/mongodb');
const { parseObjectId } = require('../utils/controllerHelpers');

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

    let decoded;
    try {
      decoded = jwt.verify(token, resolvedSecret);
    } catch (err) {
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
    const mongoStatus = getMongoStatus();
    if (!mongoStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is currently unavailable.',
      });
    }

    // Reject stale numeric ID tokens from pre-MongoDB sessions cleanly with re-login prompt
    const userId = parseObjectId(decoded.id);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Your session is invalid or outdated. Please log in again.',
        reauthRequired: true,
      });
    }

    // Verify user still exists in MongoDB Atlas
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticateToken,
};
