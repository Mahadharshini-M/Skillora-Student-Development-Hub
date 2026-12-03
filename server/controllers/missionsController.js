const { validationResult } = require('express-validator');
const MissionModel = require('../models/missionModel');
const { getDbStatus } = require('../config/db');

/**
 * Retrieve all weekly missions for the authenticated student
 * GET /api/missions
 */
async function getMissions(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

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
 * Create a new weekly mission
 * POST /api/missions
 */
async function addMission(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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
 * Update an existing weekly mission
 * PUT /api/missions/:id
 */
async function updateMission(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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

    const missionId = parseInt(req.params.id, 10);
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
 * Delete a weekly mission
 * DELETE /api/missions/:id
 */
async function deleteMission(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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

    const missionId = parseInt(req.params.id, 10);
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
 * Migrate legacy browser localStorage missions into MySQL safely
 * POST /api/missions/migrate
 */
async function migrateMissions(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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
