const express = require('express');
const { param } = require('express-validator');
const resumesController = require('../controllers/resumesController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { handleResumeUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

const idParamValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('A valid positive resume ID is required'),
];

// All resume routes require JWT authentication (private student documents)
router.use(authenticateToken);

// GET /api/resumes - List authenticated student's resumes
router.get('/', resumesController.getResumes);

// POST /api/resumes - Upload a new resume (PDF, DOC, DOCX, max 5 MB)
router.post('/', handleResumeUpload, resumesController.uploadResume);

// PUT /api/resumes/:id/primary - Set a resume as primary
router.put('/:id/primary', idParamValidation, resumesController.setPrimaryResume);

// DELETE /api/resumes/:id - Delete a resume
router.delete('/:id', idParamValidation, resumesController.deleteResume);

// GET /api/resumes/:id/file - Securely stream or download resume file
router.get('/:id/file', idParamValidation, resumesController.getResumeFile);

module.exports = router;
