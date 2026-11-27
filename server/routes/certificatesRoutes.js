const express = require('express');
const { body, param } = require('express-validator');
const certificatesController = require('../controllers/certificatesController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { handleCertificateUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Validation for adding a certificate
const addCertificateValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Certificate title is required')
    .isLength({ min: 1, max: 150 })
    .withMessage('Certificate title must be between 1 and 150 characters'),
  body('issuing_organization')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 150 })
    .withMessage('Issuing organization must be between 1 and 150 characters'),
  body('issuingOrganization')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 150 })
    .withMessage('Issuing organization must be between 1 and 150 characters'),
  // Custom check ensuring either issuing_organization or issuingOrganization is present
  body().custom((value, { req }) => {
    const org = (req.body.issuing_organization || req.body.issuingOrganization || '').trim();
    if (!org) {
      throw new Error('Issuing organization is required');
    }
    return true;
  }),
  body('issue_date')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Issue date must be between 1 and 50 characters'),
  body('issueDate')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Issue date must be between 1 and 50 characters'),
  // Custom check ensuring either issue_date or issueDate is present
  body().custom((value, { req }) => {
    const date = (req.body.issue_date || req.body.issueDate || '').trim();
    if (!date) {
      throw new Error('Issue date is required');
    }
    return true;
  }),
  body('credential_id')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Credential ID must not exceed 100 characters'),
  body('credentialId')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Credential ID must not exceed 100 characters'),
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

// Validation for updating a certificate
const updateCertificateValidationRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive certificate ID is required'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Certificate title cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Certificate title must be between 1 and 150 characters'),
  body('issuing_organization')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issuing organization cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Issuing organization must be between 1 and 150 characters'),
  body('issuingOrganization')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issuing organization cannot be empty')
    .isLength({ min: 1, max: 150 })
    .withMessage('Issuing organization must be between 1 and 150 characters'),
  body('issue_date')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue date cannot be empty')
    .isLength({ min: 1, max: 50 })
    .withMessage('Issue date must be between 1 and 50 characters'),
  body('issueDate')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Issue date cannot be empty')
    .isLength({ min: 1, max: 50 })
    .withMessage('Issue date must be between 1 and 50 characters'),
  body('credential_id')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Credential ID must not exceed 100 characters'),
  body('credentialId')
    .optional({ checkFalsy: false })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Credential ID must not exceed 100 characters'),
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
router.get('/public/:studentId', certificatesController.getPublicCertificates);

// All management routes require JWT authentication
router.use(authenticateToken);

// GET /api/certificates - Retrieve authenticated student's certificates
router.get('/', certificatesController.getCertificates);

// GET /api/certificates/:id/file - Stream/download private certificate file
router.get('/:id/file', param('id').isInt({ min: 1 }), certificatesController.getCertificateFile);

// POST /api/certificates - Add a new certificate with optional file upload
router.post(
  '/',
  handleCertificateUpload,
  addCertificateValidationRules,
  certificatesController.addCertificate
);

// PUT /api/certificates/:id - Update an existing certificate with optional file replacement
router.put(
  '/:id',
  handleCertificateUpload,
  updateCertificateValidationRules,
  certificatesController.updateCertificate
);

// DELETE /api/certificates/:id - Delete a certificate
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }),
  certificatesController.deleteCertificate
);

module.exports = router;
