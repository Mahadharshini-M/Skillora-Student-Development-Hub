const express = require('express');
const { param, query } = require('express-validator');
const studentsController = require('../controllers/studentsController');

const router = express.Router();

const directoryQueryValidation = [
  query('search')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Search query must not exceed 120 characters'),
  query('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department filter must not exceed 100 characters'),
  query('skill')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Skill filter must not exceed 100 characters'),
  query('graduation_year')
    .optional({ checkFalsy: true })
    .isInt({ min: 1990, max: 2100 })
    .withMessage('Graduation year filter must be between 1990 and 2100'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),
];

const studentIdParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive student ID is required'),
];

// GET /api/students - Public Student Directory (filters is_public = TRUE)
router.get('/', directoryQueryValidation, studentsController.getStudentsDirectory);

// GET /api/students/:id - Public Student Profile (enforces is_public = TRUE)
router.get('/:id', studentIdParamValidation, studentsController.getPublicStudentProfile);

module.exports = router;
