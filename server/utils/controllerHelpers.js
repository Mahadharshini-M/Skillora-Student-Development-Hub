const fs = require('fs');
const path = require('path');
const { validationResult } = require('express-validator');
const { getMongoStatus, mongoose } = require('../config/mongodb');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

/**
 * Safely delete an uploaded file inside a specific upload directory.
 */
function safeUnlinkFromDir(uploadDir, filePath) {
  if (!uploadDir || !filePath) return;
  try {
    const filename = path.basename(filePath);
    const resolvedPath = path.join(uploadDir, filename);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  } catch (err) {
    console.warn(`[File Warning] Failed to delete file ${filePath}: ${err.message}`);
  }
}

/**
 * Send a 400 response if express-validator found errors.
 * Returns true when validation failed (response already sent).
 */
function sendValidationErrorIfAny(req, res, uploadDir = null) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;

  if (req.file && uploadDir) {
    safeUnlinkFromDir(uploadDir, req.file.path);
  }

  res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
  return true;
}

/**
 * Send a 503 response if MongoDB Atlas is not connected.
 * Returns true when database is unavailable (response already sent).
 */
function sendDbUnavailableIfNeeded(req, res, uploadDir = null) {
  const mongoStatus = getMongoStatus();
  if (mongoStatus.connected) return false;

  if (req.file && uploadDir) {
    safeUnlinkFromDir(uploadDir, req.file.path);
  }

  res.status(503).json({
    success: false,
    message: 'Database service is temporarily unavailable. Please try again shortly.',
  });
  return true;
}

/**
 * Parse a route/query parameter into a valid 24-hex MongoDB ObjectId string, or null if invalid.
 */
function parseObjectId(rawValue) {
  const str = String(rawValue ?? '').trim();
  if (!OBJECT_ID_REGEX.test(str) || !mongoose.Types.ObjectId.isValid(str)) {
    return null;
  }
  return str;
}

module.exports = {
  safeUnlinkFromDir,
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
};
