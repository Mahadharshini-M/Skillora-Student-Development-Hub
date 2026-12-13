const UserModel = require('../models/userModel');
const storageService = require('../services/storageService');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
} = require('../utils/controllerHelpers');

/**
 * Get the authenticated student's profile.
 * GET /api/profile
 */
async function getProfile(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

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
 * Update the authenticated student's profile.
 * PUT /api/profile
 */
async function updateProfile(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const { name, department, college, bio, is_public, graduation_year } = req.body;

    const updatedStudent = await UserModel.updateProfile(req.user.id, {
      name,
      department,
      college,
      bio,
      isPublic: is_public !== undefined
        ? Boolean(is_public === true || is_public === 'true' || is_public === 1)
        : undefined,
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
 * Upload or update student avatar.
 * POST /api/profile/avatar
 */
async function uploadAvatar(req, res, next) {
  let savedUploadPath = null;
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    let avatarPath = null;

    if (req.file) {
      const saved = await storageService.saveUploadedFile({
        category: 'avatars',
        prefix: 'avatar',
        studentId: req.user.id,
        file: req.file,
      });
      avatarPath = saved.storedPath;
      savedUploadPath = saved.storedPath;
    } else if (req.body && (req.body.avatarUrl || req.body.profilePicture)) {
      const inputUrl = String(req.body.avatarUrl || req.body.profilePicture).trim();
      const hasAllowedPrefix =
        inputUrl.startsWith('data:image/') ||
        inputUrl.startsWith('http://') ||
        inputUrl.startsWith('https://') ||
        inputUrl.startsWith('/uploads/');

      if (!hasAllowedPrefix) {
        return res.status(400).json({
          success: false,
          message: 'Invalid profile picture format. Must be an image URL or image file.',
        });
      }
      avatarPath = inputUrl;
    } else {
      return res.status(400).json({
        success: false,
        message: 'No image file or avatar URL was provided.',
      });
    }

    const previousAvatar = req.user && req.user.profile_picture ? req.user.profile_picture : null;
    const updatedStudent = await UserModel.updateAvatar(req.user.id, avatarPath);

    // Clean up replaced stored avatar file so orphaned objects/files do not accumulate
    if (previousAvatar && previousAvatar.startsWith('/uploads/avatars/') && previousAvatar !== avatarPath) {
      await storageService.deleteStoredFile('avatars', previousAvatar);
    }

    return res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully!',
      profile_picture: avatarPath,
      profile: updatedStudent,
    });
  } catch (error) {
    if (savedUploadPath) {
      await storageService.deleteStoredFile('avatars', savedUploadPath);
    }
    next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
};
