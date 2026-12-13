const path = require('path');
const CertificateModel = require('../models/certificateModel');
const UserModel = require('../models/userModel');
const storageService = require('../services/storageService');
const {
  sendValidationErrorIfAny,
  sendDbUnavailableIfNeeded,
  parseObjectId,
} = require('../utils/controllerHelpers');

const CERT_MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function formatCertificate(cert) {
  return {
    ...cert,
    has_file: Boolean(cert.certificate_file),
    file_url: cert.certificate_file ? `/api/certificates/${cert.id}/file` : null,
  };
}

/**
 * Retrieve all certificates for the authenticated student.
 * GET /api/certificates
 */
async function getCertificates(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const certificates = await CertificateModel.findByUserId(req.user.id);
    const formattedCertificates = certificates.map(formatCertificate);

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
 * Add a new certificate.
 * POST /api/certificates
 */
async function addCertificate(req, res, next) {
  let savedCertPath = null;
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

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

    if (req.file) {
      const saved = await storageService.saveUploadedFile({
        category: 'certificates',
        prefix: 'cert',
        studentId: req.user.id,
        file: req.file,
      });
      savedCertPath = saved.storedPath;
    }

    const newCertificate = await CertificateModel.create({
      userId: req.user.id,
      title,
      issuingOrganization: issuing_organization || issuingOrganization,
      issueDate: issue_date || issueDate,
      credentialId: credential_id || credentialId,
      credentialUrl: credential_url || credentialUrl,
      certificateFile: savedCertPath,
    });

    return res.status(201).json({
      success: true,
      message: 'Certificate added successfully!',
      certificate: formatCertificate(newCertificate),
    });
  } catch (error) {
    if (savedCertPath) {
      await storageService.deleteStoredFile('certificates', savedCertPath);
    }
    next(error);
  }
}

/**
 * Update an existing certificate.
 * PUT /api/certificates/:id
 */
async function updateCertificate(req, res, next) {
  let newlySavedCertPath = null;
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const certificateId = parseObjectId(req.params.id);
    if (!certificateId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive certificate ID is required.',
      });
    }

    const existing = await CertificateModel.findByIdAndUser(certificateId, req.user.id);
    if (!existing) {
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

    if (req.file) {
      const saved = await storageService.saveUploadedFile({
        category: 'certificates',
        prefix: 'cert',
        studentId: req.user.id,
        file: req.file,
      });
      newlySavedCertPath = saved.storedPath;
      updates.certificate_file = saved.storedPath;
    }

    const updatedCertificate = await CertificateModel.update(certificateId, req.user.id, updates);

    if (newlySavedCertPath && existing.certificate_file && existing.certificate_file !== newlySavedCertPath) {
      await storageService.deleteStoredFile('certificates', existing.certificate_file);
    }

    return res.status(200).json({
      success: true,
      message: 'Certificate updated successfully!',
      certificate: formatCertificate(updatedCertificate),
    });
  } catch (error) {
    if (newlySavedCertPath) {
      await storageService.deleteStoredFile('certificates', newlySavedCertPath);
    }
    next(error);
  }
}

/**
 * Delete a certificate.
 * DELETE /api/certificates/:id
 */
async function deleteCertificate(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const certificateId = parseObjectId(req.params.id);
    if (!certificateId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive certificate ID is required.',
      });
    }

    const existing = await CertificateModel.findByIdAndUser(certificateId, req.user.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found or you do not have permission to delete it.',
      });
    }

    await CertificateModel.delete(certificateId, req.user.id);

    if (existing.certificate_file) {
      await storageService.deleteStoredFile('certificates', existing.certificate_file);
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
 * Stream/download a private certificate file for its owner.
 * GET /api/certificates/:id/file
 */
async function getCertificateFile(req, res, next) {
  try {
    if (sendValidationErrorIfAny(req, res)) return;
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const certificateId = parseObjectId(req.params.id);
    if (!certificateId) {
      return res.status(400).json({
        success: false,
        message: 'A valid positive certificate ID is required.',
      });
    }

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

    const safeFilename = path.basename(certificate.certificate_file);
    const ext = path.extname(safeFilename).toLowerCase();
    const sent = await storageService.sendStoredFile(res, {
      category: 'certificates',
      storedPath: certificate.certificate_file,
      contentType: CERT_MIME_TYPES[ext] || 'application/octet-stream',
      disposition: 'inline',
      downloadName: safeFilename,
    });

    if (!sent) {
      return res.status(404).json({
        success: false,
        message: 'The requested certificate file was not found on the server.',
      });
    }
    return undefined;
  } catch (error) {
    next(error);
  }
}

/**
 * Retrieve public certificates for a student's portfolio showcase.
 * GET /api/certificates/public/:studentId
 */
async function getPublicCertificates(req, res, next) {
  try {
    if (sendDbUnavailableIfNeeded(req, res)) return;

    const studentId = parseObjectId(req.params.studentId);
    if (!studentId) {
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
