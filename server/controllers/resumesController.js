const path = require('path');
const ResumeModel = require('../models/resumeModel');
const storageService = require('../services/storageService');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

const RESUME_MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/**
 * Sanitize original filename for safe storage as display name.
 */
function sanitizeDisplayName(originalName) {
  const base = path.basename(String(originalName || 'resume.pdf')).replace(/[\r\n<>:"/\\|?*]/g, '_');
  return base.slice(0, 250) || 'resume.pdf';
}

function formatResume(resume) {
  return {
    ...resume,
    file_url: `/api/resumes/${resume.id}/file`,
  };
}

/**
 * List all resumes for the authenticated student.
 * GET /api/resumes
 */
async function getResumes(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const resumes = await ResumeModel.findByUserId(req.user.id);
    const formattedResumes = resumes.map(formatResume);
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
 * Upload a new resume for the authenticated student.
 * POST /api/resumes
 */
async function uploadResume(req, res, next) {
  let savedResumePath = null;
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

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
    const saved = await storageService.saveUploadedFile({
      category: 'resumes',
      prefix: 'resume',
      studentId: req.user.id,
      file: req.file,
    });
    savedResumePath = saved.storedPath;

    const created = await ResumeModel.create({
      userId: req.user.id,
      fileName: safeOriginalName,
      filePath: saved.storedPath,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      isPrimary: Boolean(wantPrimary),
    });

    return res.status(201).json({
      success: true,
      message: 'Resume uploaded successfully!',
      resume: formatResume(created),
    });
  } catch (error) {
    if (savedResumePath) {
      await storageService.deleteStoredFile('resumes', savedResumePath);
    }
    next(error);
  }
}

/**
 * Set a resume as the primary resume for the authenticated student.
 * PUT /api/resumes/:id/primary
 */
async function setPrimaryResume(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const resumeId = parseObjectId(req.params.id);
    if (!resumeId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive resume ID is required.',
      });
    }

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
      resume: formatResume(updated),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a resume belonging to the authenticated student.
 * DELETE /api/resumes/:id
 */
async function deleteResume(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const resumeId = parseObjectId(req.params.id);
    if (!resumeId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive resume ID is required.',
      });
    }

    const existing = await ResumeModel.findByIdAndUser(resumeId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found or you do not have permission to delete it.',
      });
    }

    await ResumeModel.delete(resumeId, req.user.id);

    if (existing.file_path) {
      await storageService.deleteStoredFile('resumes', existing.file_path);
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
 * Stream or download a private resume belonging to the authenticated student.
 * GET /api/resumes/:id/file
 */
async function getResumeFile(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const resumeId = parseObjectId(req.params.id);
    if (!resumeId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive resume ID is required.',
      });
    }

    const resume = await ResumeModel.findByIdAndUser(resumeId, req.user.id);
    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found or you do not have permission to access this file.',
      });
    }

    const safeFilename = path.basename(resume.file_path);
    const ext = path.extname(safeFilename).toLowerCase();
    const contentType = RESUME_MIME_TYPES[ext] || resume.file_type || 'application/octet-stream';
    const disposition = req.query.download === '1' || req.query.download === 'true' ? 'attachment' : 'inline';
    const downloadName = sanitizeDisplayName(resume.file_name);

    const sent = await storageService.sendStoredFile(res, {
      category: 'resumes',
      storedPath: resume.file_path,
      contentType,
      disposition,
      downloadName,
    });

    if (!sent) {
      return res.status(404).json({
        success: false,
        message: 'The requested resume file was not found on the server.',
      });
    }
    return undefined;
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
