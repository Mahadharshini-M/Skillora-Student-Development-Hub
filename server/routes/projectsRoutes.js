const express = require('express');
const { body, param } = require('express-validator');
const projectsController = require('../controllers/projectsController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation for adding a project
const addProjectValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Project title is required')
    .isLength({ min: 1, max: 150 })
    .withMessage('Project title must be between 1 and 150 characters'),
  body('description')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('technologies')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Technologies must not exceed 255 characters'),
  body('project_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Project link must be a valid URL (starting with http:// or https://)'),
  body('github_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('GitHub link must be a valid URL (starting with http:// or https://)'),
  body('status')
    .optional()
    .isIn(['In Progress', 'Completed', 'Planned'])
    .withMessage('Status must be In Progress, Completed, or Planned'),
];

// Validation for updating a project
const updateProjectValidationRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive project ID is required'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Project title cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Project title must be between 1 and 150 characters'),
  body('description')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('technologies')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Technologies must not exceed 255 characters'),
  body('project_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Project link must be a valid URL (starting with http:// or https://)'),
  body('github_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('GitHub link must be a valid URL (starting with http:// or https://)'),
  body('status')
    .optional()
    .isIn(['In Progress', 'Completed', 'Planned'])
    .withMessage('Status must be In Progress, Completed, or Planned'),
];

// Public route for public portfolio showcase
router.get('/public/:studentId', projectsController.getPublicProjects);

// All management routes require authentication
router.use(authenticateToken);

// GET /api/projects - Retrieve authenticated student's projects
router.get('/', projectsController.getProjects);

// POST /api/projects - Add a new project
router.post('/', addProjectValidationRules, projectsController.addProject);

// PUT /api/projects/:id - Update an existing project
router.put('/:id', updateProjectValidationRules, projectsController.updateProject);

// DELETE /api/projects/:id - Delete a project
router.delete('/:id', projectsController.deleteProject);

module.exports = router;
