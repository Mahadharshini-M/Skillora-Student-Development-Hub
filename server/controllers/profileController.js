const { validationResult } = require('express-validator');
const UserModel = require('../models/userModel');
const { getDbStatus } = require('../config/db');

/**
 * Get the authenticated student's profile
 * GET /api/profile
 */
async function getProfile(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    // Always fetch fresh profile data from database using verified token ID
    const student = await UserModel.findById(req.user.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      profile: student,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update the authenticated student's profile
 * PUT /api/profile
 */
async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const { name, department, college, bio, is_public, graduation_year } = req.body;

    // Execute update strictly for the verified token's student ID
    const updatedStudent = await UserModel.updateProfile(req.user.id, {
      name,
      department,
      college,
      bio,
      isPublic: is_public !== undefined ? Boolean(is_public === true || is_public === 'true' || is_public === 1) : undefined,
      graduationYear: graduation_year !== undefined
        ? (graduation_year === '' || graduation_year === null ? null : parseInt(graduation_year, 10))
        : undefined,
    });

    return res.status(200).json({
      success: true,
      message: 'Student profile updated successfully!',
      profile: updatedStudent,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Upload or update student avatar
 * POST /api/profile/avatar
 */
async function uploadAvatar(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    let avatarPath = null;

    // Case 1: Uploaded via multipart form-data
    if (req.file) {
      avatarPath = `/uploads/avatars/${req.file.filename}`;
    }
    // Case 2: Uploaded via JSON body (URL or base64 image string)
    else if (req.body && (req.body.avatarUrl || req.body.profilePicture)) {
      const inputUrl = (req.body.avatarUrl || req.body.profilePicture).trim();
      // Basic validation for URL or base64 data image
      if (inputUrl.startsWith('data:image/') || inputUrl.startsWith('http://') || inputUrl.startsWith('https://') || inputUrl.startsWith('/uploads/')) {
        avatarPath = inputUrl;
      } else {
        return res.status(400).json({
          success: false,
          message: 'Invalid profile picture format. Must be an image URL or image file.',
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'No image file or avatar URL was provided.',
      });
    }

    // Persist new avatar in database strictly for verified student ID
    const updatedStudent = await UserModel.updateAvatar(req.user.id, avatarPath);

    return res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully!',
      profile_picture: avatarPath,
      profile: updatedStudent,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
};
