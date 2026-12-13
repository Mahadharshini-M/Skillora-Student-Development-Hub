const SkillModel = require('../models/skillModel');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

/**
 * Retrieve all skills for the authenticated student.
 * GET /api/skills
 */
async function getSkills(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const [skills, stats] = await Promise.all([
      SkillModel.findByUserId(req.user.id),
      SkillModel.getStats(req.user.id),
    ]);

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
 * Add a new skill.
 * POST /api/skills
 */
async function addSkill(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const { name, category, proficiency_level, progress } = req.body;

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
 * Update an existing skill.
 * PUT /api/skills/:id
 */
async function updateSkill(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const skillId = parseObjectId(req.params.id);
    if (!skillId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid skill ID provided.',
      });
    }

    const existing = await SkillModel.findByIdAndUser(skillId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found or you do not have permission to modify it.',
      });
    }

    const { name, category, proficiency_level, progress } = req.body;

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
 * Delete a skill.
 * DELETE /api/skills/:id
 */
async function deleteSkill(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const skillId = parseObjectId(req.params.id);
    if (!skillId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid skill ID provided.',
      });
    }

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
