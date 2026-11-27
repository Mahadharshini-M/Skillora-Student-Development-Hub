const express = require('express');
const { body, param } = require('express-validator');
const skillsController = require('../controllers/skillsController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation for adding a skill
const addSkillValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Skill name is required')
    .isLength({ min: 1, max: 120 })
    .withMessage('Skill name must be between 1 and 120 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Skill category is required')
    .isLength({ max: 80 })
    .withMessage('Category must not exceed 80 characters'),
  body('proficiency_level')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Proficiency level must be Beginner, Intermediate, or Advanced'),
  body('progress')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Progress must be an integer between 0 and 100'),
];

// Validation for updating a skill
const updateSkillValidationRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive skill ID is required'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Skill name cannot be empty')
    .isLength({ min: 1, max: 120 })
    .withMessage('Skill name must be between 1 and 120 characters'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isLength({ max: 80 })
    .withMessage('Category must not exceed 80 characters'),
  body('proficiency_level')
    .optional()
    .isIn(['Beginner', 'Intermediate', 'Advanced'])
    .withMessage('Proficiency level must be Beginner, Intermediate, or Advanced'),
  body('progress')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Progress must be an integer between 0 and 100'),
];

// All skills routes are authenticated
router.use(authenticateToken);

// GET /api/skills - Retrieve student's skills
router.get('/', skillsController.getSkills);

// POST /api/skills - Add a new skill
router.post('/', addSkillValidationRules, skillsController.addSkill);

// PUT /api/skills/:id - Update an existing skill
router.put('/:id', updateSkillValidationRules, skillsController.updateSkill);

// DELETE /api/skills/:id - Delete a skill
router.delete('/:id', skillsController.deleteSkill);

module.exports = router;
