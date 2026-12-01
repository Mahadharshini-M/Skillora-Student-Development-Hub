const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');
const CertificateModel = require('../models/certificateModel');
const UserModel = require('../models/userModel');
const { getDbStatus } = require('../config/db');
const { certUploadDir } = require('../middleware/uploadMiddleware');

/**
 * Helper to safely delete an uploaded file from disk
 * @param {string} filePath
 */
function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    const filename = path.basename(filePath);
    const resolvedPath = path.join(certUploadDir, filename);
    if (fs.existsSync(resolvedPath)) {
      fs.unlinkSync(resolvedPath);
    }
  } catch (err) {
    console.warn(`[File Warning] Failed to delete file ${filePath}: ${err.message}`);
  }
}

/**
 * Retrieve all certificates for the authenticated student
 * GET /api/certificates
 */
async function getCertificates(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const certificates = await CertificateModel.findByUserId(req.user.id);

    const formattedCertificates = certificates.map((c) => ({
      ...c,
      has_file: Boolean(c.certificate_file),
      file_url: c.certificate_file ? `/api/certificates/${c.id}/file` : null,
    }));

    return res.status(200).json({
      success: true,
      count: formattedCertificates.length,
      certificates: formattedCertificates,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add a new certificate
 * POST /api/certificates
 */
async function addCertificate(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      if (req.file) safeUnlink(req.file.path);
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
      if (req.file) safeUnlink(req.file.path);
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const {
      title,
      issuing_organization,
      issuingOrganization,
      issue_date,
      issueDate,
      credential_id,
      credentialId,
      credential_url,
      credentialUrl,
    } = req.body;

    const org = issuing_organization || issuingOrganization;
    const date = issue_date || issueDate;
    const credId = credential_id || credentialId;
    const credUrl = credential_url || credentialUrl;

    let certFilePath = null;
    if (req.file) {
      certFilePath = `/uploads/certificates/${path.basename(req.file.path)}`;
    }

    const newCertificate = await CertificateModel.create({
      userId: req.user.id,
      title,
      issuingOrganization: org,
      issueDate: date,
      credentialId: credId,
      credentialUrl: credUrl,
      certificateFile: certFilePath,
    });

    return res.status(201).json({
      success: true,
      message: 'Certificate added successfully!',
      certificate: {
        ...newCertificate,
        has_file: Boolean(newCertificate.certificate_file),
        file_url: newCertificate.certificate_file ? `/api/certificates/${newCertificate.id}/file` : null,
      },
    });
  } catch (error) {
    if (req.file) safeUnlink(req.file.path);
    next(error);
  }
}

/**
 * Update an existing certificate
 * PUT /api/certificates/:id
 */
async function updateCertificate(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      if (req.file) safeUnlink(req.file.path);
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
      if (req.file) safeUnlink(req.file.path);
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const certificateId = parseInt(req.params.id, 10);
    const existing = await CertificateModel.findByIdAndUser(certificateId, req.user.id);
    if (!existing) {
      if (req.file) safeUnlink(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Certificate not found or you do not have permission to modify it.',
      });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.issuing_organization !== undefined) updates.issuing_organization = req.body.issuing_organization;
    if (req.body.issuingOrganization !== undefined) updates.issuing_organization = req.body.issuingOrganization;
    if (req.body.issue_date !== undefined) updates.issue_date = req.body.issue_date;
    if (req.body.issueDate !== undefined) updates.issue_date = req.body.issueDate;
    if (req.body.credential_id !== undefined) updates.credential_id = req.body.credential_id;
    if (req.body.credentialId !== undefined) updates.credential_id = req.body.credentialId;
    if (req.body.credential_url !== undefined) updates.credential_url = req.body.credential_url;
    if (req.body.credentialUrl !== undefined) updates.credential_url = req.body.credentialUrl;

    // Handle file replacement if a new file was uploaded
    if (req.file) {
      if (existing.certificate_file) {
        safeUnlink(existing.certificate_file);
      }
      updates.certificate_file = `/uploads/certificates/${path.basename(req.file.path)}`;
    }

    const updatedCertificate = await CertificateModel.update(certificateId, req.user.id, updates);

    return res.status(200).json({
      success: true,
      message: 'Certificate updated successfully!',
      certificate: {
        ...updatedCertificate,
        has_file: Boolean(updatedCertificate.certificate_file),
        file_url: updatedCertificate.certificate_file ? `/api/certificates/${updatedCertificate.id}/file` : null,
      },
    });
  } catch (error) {
    if (req.file) safeUnlink(req.file.path);
    next(error);
  }
}

/**
 * Delete a certificate
 * DELETE /api/certificates/:id
 */
async function deleteCertificate(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const certificateId = parseInt(req.params.id, 10);
    const existing = await CertificateModel.findByIdAndUser(certificateId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found or you do not have permission to delete it.',
      });
    }

    await CertificateModel.delete(certificateId, req.user.id);

    // Safely remove file from server storage
    if (existing.certificate_file) {
      safeUnlink(existing.certificate_file);
    }

    return res.status(200).json({
      success: true,
      message: `Certificate "${existing.title}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Securely stream/download certificate file for the authenticated student
 * GET /api/certificates/:id/file
 */
async function getCertificateFile(req, res, next) {
  try {
    const certificateId = parseInt(req.params.id, 10);
    const certificate = await CertificateModel.findByIdAndUser(certificateId, req.user.id);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found or you do not have permission to access this file.',
      });
    }

    if (!certificate.certificate_file) {
      return res.status(404).json({
        success: false,
        message: 'No file has been uploaded for this certificate.',
      });
    }

    // Protect against path traversal using path.basename
    const safeFilename = path.basename(certificate.certificate_file);
    const fullPath = path.join(certUploadDir, safeFilename);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        message: 'The requested certificate file was not found on the server.',
      });
    }

    // Determine MIME type and serve
    const ext = path.extname(safeFilename).toLowerCase();
    const mimeTypes = {
      '.pdf': 'application/pdf',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    };

    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);

    return res.sendFile(fullPath);
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve public certificates for a student's portfolio showcase
 * GET /api/certificates/public/:studentId
 */
async function getPublicCertificates(req, res, next) {
  try {
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable.',
      });
    }

    const studentId = parseInt(req.params.studentId, 10);
    if (!studentId || isNaN(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid student ID is required.',
      });
    }

    const userStatus = await UserModel.findPublicStatus(studentId);
    if (!userStatus) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }
    if (!userStatus.is_public) {
      return res.status(403).json({
        success: false,
        message: 'This student profile is private.',
      });
    }

    const certificates = await CertificateModel.getPublicCertificates(studentId);

    return res.status(200).json({
      success: true,
      count: certificates.length,
      certificates,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCertificates,
  addCertificate,
  updateCertificate,
  deleteCertificate,
  getCertificateFile,
  getPublicCertificates,
};
