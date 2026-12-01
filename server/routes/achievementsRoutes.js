const express = require('express');
const { body, param } = require('express-validator');
const achievementsController = require('../controllers/achievementsController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const validCategories = [
  'Academic',
  'Hackathon',
  'Competition',
  'Leadership',
  'Certification',
  'Sports',
  'Extracurricular',
  'Other',
];

const MONTHS = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

function isValidCalendarDate(year, month, day) {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function isValidAchievementDate(value) {
  const str = String(value || '').trim();
  if (!str || str.length > 50) return false;

  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoMatch) {
    return isValidCalendarDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // YYYY
  if (/^(19|20)\d{2}$/.test(str)) {
    return true;
  }

  // Month DD, YYYY or Month DD YYYY
  const mdyMatch = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(str);
  if (mdyMatch) {
    const month = MONTHS[mdyMatch[1].toLowerCase()];
    if (!month) return false;
    return isValidCalendarDate(Number(mdyMatch[3]), month, Number(mdyMatch[2]));
  }

  // Month YYYY
  const myMatch = /^([A-Za-z]+)\s+(\d{4})$/.exec(str);
  if (myMatch) {
    const month = MONTHS[myMatch[1].toLowerCase()];
    const year = Number(myMatch[2]);
    return Boolean(month) && year >= 1900 && year <= 2100;
  }

  return false;
}

// Validation rules for adding an achievement
const addAchievementValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Achievement title is required')
    .isLength({ min: 1, max: 150 })
    .withMessage('Achievement title must be between 1 and 150 characters'),
  body('description')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(validCategories)
    .withMessage(`Category must be one of: ${validCategories.join(', ')}`),
  body('achievement_date')
    .optional({ checkFalsy: true })
    .trim()
    .custom((val) => {
      if (!isValidAchievementDate(val)) {
        throw new Error('Achievement date must be a valid date (e.g. YYYY-MM-DD)');
      }
      return true;
    }),
  body('achievementDate')
    .optional({ checkFalsy: true })
    .trim()
    .custom((val) => {
      if (!isValidAchievementDate(val)) {
        throw new Error('Achievement date must be a valid date (e.g. YYYY-MM-DD)');
      }
      return true;
    }),
  body().custom((value, { req }) => {
    const date = (req.body.achievement_date || req.body.achievementDate || '').trim();
    if (!date) {
      throw new Error('Achievement date is required');
    }
    if (!isValidAchievementDate(date)) {
      throw new Error('Achievement date must be a valid date (e.g. YYYY-MM-DD)');
    }
    return true;
  }),
  body('issuing_organization')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Issuing organization must not exceed 150 characters'),
  body('issuingOrganization')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Issuing organization must not exceed 150 characters'),
  body('credential_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Credential URL must be a valid web address (starting with http:// or https://)'),
  body('credentialUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Credential URL must be a valid web address (starting with http:// or https://)'),
];

// Validation rules for updating an achievement
const updateAchievementValidationRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive achievement ID is required'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Achievement title cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Achievement title must be between 1 and 150 characters'),
  body('description')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty')
    .isIn(validCategories)
    .withMessage(`Category must be one of: ${validCategories.join(', ')}`),
  body('achievement_date')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Achievement date cannot be empty')
    .custom((val) => {
      if (!isValidAchievementDate(val)) {
        throw new Error('Achievement date must be a valid date (e.g. YYYY-MM-DD)');
      }
      return true;
    }),
  body('achievementDate')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Achievement date cannot be empty')
    .custom((val) => {
      if (!isValidAchievementDate(val)) {
        throw new Error('Achievement date must be a valid date (e.g. YYYY-MM-DD)');
      }
      return true;
    }),
  body('issuing_organization')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Issuing organization must not exceed 150 characters'),
  body('issuingOrganization')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Issuing organization must not exceed 150 characters'),
  body('credential_url')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Credential URL must be a valid web address (starting with http:// or https://)'),
  body('credentialUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Credential URL must be a valid web address (starting with http:// or https://)'),
];

// Public route for public portfolio showcase
router.get('/public/:studentId', achievementsController.getPublicAchievements);

// All management routes require JWT authentication
router.use(authenticateToken);

// GET /api/achievements - Retrieve authenticated student's achievements
router.get('/', achievementsController.getAchievements);

// POST /api/achievements - Add a new achievement
router.post('/', addAchievementValidationRules, achievementsController.addAchievement);

// PUT /api/achievements/:id - Update an existing achievement
router.put('/:id', updateAchievementValidationRules, achievementsController.updateAchievement);

// DELETE /api/achievements/:id - Delete an achievement
router.delete('/:id', param('id').isInt({ min: 1 }), achievementsController.deleteAchievement);

module.exports = router;
