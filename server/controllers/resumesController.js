const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');
const ResumeModel = require('../models/resumeModel');
const { getDbStatus } = require('../config/db');
const { resumeUploadDir } = require('../middleware/uploadMiddleware');

/**
 * Helper to safely unlink a resume file from disk
 * @param {string} filePath
 */
function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    const filename = path.basename(filePath);
    const resolvedPath = path.join(resumeUploadDir, filename);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  } catch (err) {
    console.warn(`[File Warning] Failed to delete resume file ${filePath}: ${err.message}`);
  }
}

/**
 * Sanitize original filename for safe storage as display name
 * @param {string} originalName
 * @returns {string}
 */
function sanitizeDisplayName(originalName) {
  const base = path.basename(String(originalName || 'resume.pdf')).replace(/[\r\n<>:"/\\|?*]/g, '_');
  return base.slice(0, 250) || 'resume.pdf';
}

/**
 * List all resumes for the authenticated student
 * GET /api/resumes
 */
async function getResumes(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const resumes = await ResumeModel.findByUserId(req.user.id);
    const formattedResumes = resumes.map((r) => ({
      ...r,
      file_url: `/api/resumes/${r.id}/file`,
    }));

    const primaryResume = formattedResumes.find((r) => r.is_primary) || null;

    return res.status(200).json({
      success: true,
      count: formattedResumes.length,
      primaryResume,
      resumes: formattedResumes,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Upload a new resume for the authenticated student
 * POST /api/resumes
 */
async function uploadResume(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      if (req.file) safeUnlink(req.file.path);
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a valid PDF, DOC, or DOCX resume file.',
      });
    }

    const wantPrimary =
      req.body &&
      (req.body.is_primary === true ||
        req.body.is_primary === 'true' ||
        req.body.is_primary === '1' ||
        req.body.replace_primary === 'true');

    const safeOriginalName = sanitizeDisplayName(req.file.originalname);
    const relativePath = `/uploads/resumes/${path.basename(req.file.path)}`;

    const created = await ResumeModel.create({
      userId: req.user.id,
      fileName: safeOriginalName,
      filePath: relativePath,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      isPrimary: Boolean(wantPrimary),
    });

    return res.status(201).json({
      success: true,
      message: 'Resume uploaded successfully!',
      resume: {
        ...created,
        file_url: `/api/resumes/${created.id}/file`,
      },
    });
  } catch (error) {
    if (req.file) safeUnlink(req.file.path);
    next(error);
  }
}

/**
 * Set a resume as the primary resume for the authenticated student
 * PUT /api/resumes/:id/primary
 */
async function setPrimaryResume(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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

    const resumeId = parseInt(req.params.id, 10);
    const updated = await ResumeModel.setPrimary(resumeId, req.user.id);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found or you do not have permission to update it.',
      });
    }

    return res.status(200).json({
      success: true,
      message: `"${updated.file_name}" is now set as your primary resume.`,
      resume: {
        ...updated,
        file_url: `/api/resumes/${updated.id}/file`,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a resume belonging to the authenticated student
 * DELETE /api/resumes/:id
 */
async function deleteResume(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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

    const resumeId = parseInt(req.params.id, 10);
    const existing = await ResumeModel.findByIdAndUser(resumeId, req.user.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found or you do not have permission to delete it.',
      });
    }

    await ResumeModel.delete(resumeId, req.user.id);

    if (existing.file_path) {
      safeUnlink(existing.file_path);
    }

    return res.status(200).json({
      success: true,
      message: `Resume "${existing.file_name}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Securely view or download a private resume belonging to the authenticated student
 * GET /api/resumes/:id/file
 */
async function getResumeFile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map((err) => ({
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

    const resumeId = parseInt(req.params.id, 10);
    const resume = await ResumeModel.findByIdAndUser(resumeId, req.user.id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found or you do not have permission to access this file.',
      });
    }

    const safeFilename = path.basename(resume.file_path);
    const fullPath = path.join(resumeUploadDir, safeFilename);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        message: 'The requested resume file was not found on the server.',
      });
    }

    const ext = path.extname(safeFilename).toLowerCase();
    const mimeTypes = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };

    const contentType = mimeTypes[ext] || resume.file_type || 'application/octet-stream';
    const disposition = req.query.download === '1' || req.query.download === 'true' ? 'attachment' : 'inline';
    const downloadName = sanitizeDisplayName(resume.file_name);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${downloadName}"`);

    return res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getResumes,
  uploadResume,
  setPrimaryResume,
  deleteResume,
  getResumeFile,
};
