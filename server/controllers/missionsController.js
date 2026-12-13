const MissionModel = require('../models/missionModel');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

/**
 * Retrieve all weekly missions for the authenticated student.
 * GET /api/missions
 */
async function getMissions(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const missions = await MissionModel.findByUserId(req.user.id);
    const completed = missions.filter((m) => m.is_completed).length;

    return res.status(200).json({
      success: true,
      count: missions.length,
      completedCount: completed,
      missions,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create a new weekly mission.
 * POST /api/missions
 */
async function addMission(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const title = req.body.title;
    const isCompleted = req.body.is_completed !== undefined ? Boolean(req.body.is_completed) : false;

    const mission = await MissionModel.create({
      userId: req.user.id,
      title,
      isCompleted,
    });

    return res.status(201).json({
      success: true,
      message: 'Weekly mission added!',
      mission,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an existing weekly mission.
 * PUT /api/missions/:id
 */
async function updateMission(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const missionId = parseObjectId(req.params.id);
    if (!missionId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive mission ID is required.',
      });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.is_completed !== undefined) {
      updates.is_completed = Boolean(
        req.body.is_completed === true || req.body.is_completed === 'true' || req.body.is_completed === 1
      );
    }

    const updated = await MissionModel.update(missionId, req.user.id, updates);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Mission not found or you do not have permission to modify it.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Weekly mission updated.',
      mission: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a weekly mission.
 * DELETE /api/missions/:id
 */
async function deleteMission(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const missionId = parseObjectId(req.params.id);
    if (!missionId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive mission ID is required.',
      });
    }

    const deleted = await MissionModel.delete(missionId, req.user.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Mission not found or you do not have permission to delete it.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Weekly mission deleted.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Migrate legacy browser localStorage missions into MySQL safely.
 * POST /api/missions/migrate
 */
async function migrateMissions(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const incoming = Array.isArray(req.body.missions) ? req.body.missions.slice(0, 50) : [];
    const { inserted, missions } = await MissionModel.migrateBatch(req.user.id, incoming);

    return res.status(200).json({
      success: true,
      migratedCount: inserted,
      count: missions.length,
      missions,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMissions,
  addMission,
  updateMission,
  deleteMission,
  migrateMissions,
};
