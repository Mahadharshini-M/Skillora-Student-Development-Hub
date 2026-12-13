const AchievementModel = require('../models/achievementModel');
const UserModel = require('../models/userModel');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

/**
 * Retrieve all achievements for the authenticated student.
 * GET /api/achievements
 */
async function getAchievements(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const achievements = await AchievementModel.findByUserId(req.user.id);

    const categoryStats = achievements.reduce((acc, ach) => {
      acc[ach.category] = (acc[ach.category] || 0) + 1;
      return acc;
    }, {});

    return res.status(200).json({
      success: true,
      count: achievements.length,
      achievements,
      stats: {
        total: achievements.length,
        categories: categoryStats,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a new achievement.
 * POST /api/achievements
 */
async function addAchievement(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const {
      title,
      description,
      category,
      achievement_date,
      achievementDate,
      issuing_organization,
      issuingOrganization,
      credential_url,
      credentialUrl,
    } = req.body;

    const newAchievement = await AchievementModel.create({
      userId: req.user.id,
      title,
      description,
      category,
      achievementDate: achievement_date || achievementDate,
      issuingOrganization: issuing_organization || issuingOrganization,
      credentialUrl: credential_url || credentialUrl,
    });

    return res.status(201).json({
      success: true,
      message: 'Achievement added successfully!',
      achievement: newAchievement,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an existing achievement.
 * PUT /api/achievements/:id
 */
async function updateAchievement(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const achievementId = parseObjectId(req.params.id);
    if (!achievementId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive achievement ID is required.',
      });
    }

    const existing = await AchievementModel.findByIdAndUser(achievementId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Achievement not found or you do not have permission to modify it.',
      });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.achievement_date !== undefined) updates.achievement_date = req.body.achievement_date;
    if (req.body.achievementDate !== undefined) updates.achievement_date = req.body.achievementDate;
    if (req.body.issuing_organization !== undefined) updates.issuing_organization = req.body.issuing_organization;
    if (req.body.issuingOrganization !== undefined) updates.issuing_organization = req.body.issuingOrganization;
    if (req.body.credential_url !== undefined) updates.credential_url = req.body.credential_url;
    if (req.body.credentialUrl !== undefined) updates.credential_url = req.body.credentialUrl;

    const updatedAchievement = await AchievementModel.update(achievementId, req.user.id, updates);

    return res.status(200).json({
      success: true,
      message: 'Achievement updated successfully!',
      achievement: updatedAchievement,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete an achievement.
 * DELETE /api/achievements/:id
 */
async function deleteAchievement(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const achievementId = parseObjectId(req.params.id);
    if (!achievementId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive achievement ID is required.',
      });
    }

    const existing = await AchievementModel.findByIdAndUser(achievementId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Achievement not found or you do not have permission to delete it.',
      });
    }

    await AchievementModel.delete(achievementId, req.user.id);

    return res.status(200).json({
      success: true,
      message: `Achievement "${existing.title}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve public achievements for a student's portfolio showcase.
 * GET /api/achievements/public/:studentId
 */
async function getPublicAchievements(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const studentId = parseObjectId(req.params.studentId);
    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'A valid student ID is required.',
      });
    }

    const userStatus = await UserModel.findPublicStatus(studentId);
    if (!userStatus) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }
    if (!userStatus.is_public) {
      return res.status(403).json({
        success: false,
        message: 'This student profile is private.',
      });
    }

    const achievements = await AchievementModel.getPublicAchievements(studentId);

    return res.status(200).json({
      success: true,
      count: achievements.length,
      achievements,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAchievements,
  addAchievement,
  updateAchievement,
  deleteAchievement,
  getPublicAchievements,
};
