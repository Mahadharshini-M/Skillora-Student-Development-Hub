const express = require('express');
const { body, param } = require('express-validator');
const missionsController = require('../controllers/missionsController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const addMissionRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Mission title is required')
    .isLength({ min: 1, max: 150 })
    .withMessage('Mission title must be between 1 and 150 characters'),
  body('is_completed')
    .optional()
    .isBoolean()
    .withMessage('is_completed must be a boolean'),
];

const updateMissionRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive mission ID is required'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Mission title cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Mission title must be between 1 and 150 characters'),
  body('is_completed')
    .optional()
    .isBoolean()
    .withMessage('is_completed must be a boolean'),
];

const migrateMissionsRules = [
  body('missions')
    .isArray({ max: 50 })
    .withMessage('missions must be an array of at most 50 items'),
  body('missions.*.title')
    .trim()
    .notEmpty()
    .withMessage('Each migrated mission must have a title')
    .isLength({ max: 150 }),
];

// All weekly mission routes require authentication
router.use(authenticateToken);

router.get('/', missionsController.getMissions);
router.post('/', addMissionRules, missionsController.addMission);
router.post('/migrate', migrateMissionsRules, missionsController.migrateMissions);
router.put('/:id', updateMissionRules, missionsController.updateMission);
router.delete('/:id', param('id').isInt({ min: 1 }), missionsController.deleteMission);

module.exports = router;
