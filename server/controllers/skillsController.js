const { validationResult } = require('express-validator');
const SkillModel = require('../models/skillModel');
const { getDbStatus } = require('../config/db');

/**
 * Retrieve all skills for the authenticated student
 * GET /api/skills
 */
async function getSkills(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const skills = await SkillModel.findByUserId(req.user.id);
    const stats = await SkillModel.getStats(req.user.id);

    return res.status(200).json({
      success: true,
      count: skills.length,
      skills,
      stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a new skill
 * POST /api/skills
 */
async function addSkill(req, res, next) {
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

    const { name, category, proficiency_level, progress } = req.body;

    // Check duplicate skill name for this student
    const existing = await SkillModel.findByNameAndUser(name, req.user.id);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A skill named "${name.trim()}" already exists in your skills matrix.`,
      });
    }

    const newSkill = await SkillModel.create({
      userId: req.user.id,
      name,
      category,
      proficiencyLevel: proficiency_level,
      progress,
    });

    return res.status(201).json({
      success: true,
      message: 'Skill added successfully!',
      skill: newSkill,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update an existing skill
 * PUT /api/skills/:id
 */
async function updateSkill(req, res, next) {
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

    const skillId = parseInt(req.params.id, 10);
    if (!skillId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid skill ID provided.',
      });
    }

    // Ensure the skill exists and belongs to the authenticated student
    const existing = await SkillModel.findByIdAndUser(skillId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found or you do not have permission to modify it.',
      });
    }

    const { name, category, proficiency_level, progress } = req.body;

    // If changing name, ensure new name is not a duplicate
    if (name && name.trim().toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await SkillModel.findByNameAndUser(name, req.user.id, skillId);
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Another skill named "${name.trim()}" already exists in your skills matrix.`,
        });
      }
    }

    const updatedSkill = await SkillModel.update(skillId, req.user.id, {
      name,
      category,
      proficiency_level,
      progress,
    });

    return res.status(200).json({
      success: true,
      message: 'Skill updated successfully!',
      skill: updatedSkill,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a skill
 * DELETE /api/skills/:id
 */
async function deleteSkill(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const skillId = parseInt(req.params.id, 10);
    if (!skillId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid skill ID provided.',
      });
    }

    // Ensure skill exists and belongs strictly to authenticated student
    const existing = await SkillModel.findByIdAndUser(skillId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found or you do not have permission to delete it.',
      });
    }

    await SkillModel.delete(skillId, req.user.id);

    return res.status(200).json({
      success: true,
      message: `Skill "${existing.name}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSkills,
  addSkill,
  updateSkill,
  deleteSkill,
};
