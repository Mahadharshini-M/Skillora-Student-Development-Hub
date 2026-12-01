const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profileController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { handleAvatarUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Validation rules for updating profile
const updateProfileValidationRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be between 2 and 120 characters'),
  body('department')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department must not exceed 100 characters'),
  body('college')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 150 })
    .withMessage('College must not exceed 150 characters'),
  body('bio')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio must not exceed 500 characters'),
  body('is_public')
    .optional()
    .isBoolean()
    .withMessage('Profile visibility (is_public) must be a boolean value'),
  body('graduation_year')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1990, max: 2100 })
    .withMessage('Graduation year must be between 1990 and 2100'),
];

// All profile endpoints require authentication
router.use(authenticateToken);

// GET /api/profile - View own profile
router.get('/', profileController.getProfile);

// PUT /api/profile - Edit own profile
router.put('/', updateProfileValidationRules, profileController.updateProfile);

// POST /api/profile/avatar - Upload profile picture
router.post('/avatar', handleAvatarUpload, profileController.uploadAvatar);

module.exports = router;
