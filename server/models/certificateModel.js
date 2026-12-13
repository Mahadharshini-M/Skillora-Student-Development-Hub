const Certificate = require('./mongoose/Certificate');
const { parseObjectId } = require('../utils/controllerHelpers');

/**
 * Certificate Model - MongoDB/Mongoose operations for student certificates
 */
class CertificateModel {
  static async findByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    const docs = await Certificate.find({ user_id: validUserId }).sort({ created_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async findByIdAndUser(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const doc = await Certificate.findOne({ _id: validId, user_id: validUserId });
    return doc ? doc.toJSON() : null;
  }

  static async create({
    userId,
    title,
    issuingOrganization,
    issueDate,
    credentialId = null,
    credentialUrl = null,
    certificateFile = null,
  }) {
    const doc = await Certificate.create({
      user_id: userId,
      title: String(title || '').trim(),
      issuing_organization: String(issuingOrganization || '').trim(),
      issue_date: String(issueDate || '').trim(),
      credential_id:
        credentialId && String(credentialId).trim() ? String(credentialId).trim() : null,
      credential_url:
        credentialUrl && String(credentialUrl).trim() ? String(credentialUrl).trim() : null,
      certificate_file:
        certificateFile && String(certificateFile).trim()
          ? String(certificateFile).trim()
          : null,
    });

    return doc.toJSON();
  }

  static async update(id, userId, updates) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return null;

    const setFields = {};

    if (updates.title !== undefined) {
      setFields.title = String(updates.title).trim();
    }
    if (updates.issuing_organization !== undefined || updates.issuingOrganization !== undefined) {
      const org =
        updates.issuing_organization !== undefined
          ? updates.issuing_organization
          : updates.issuingOrganization;
      setFields.issuing_organization = String(org).trim();
    }
    if (updates.issue_date !== undefined || updates.issueDate !== undefined) {
      const date =
        updates.issue_date !== undefined ? updates.issue_date : updates.issueDate;
      setFields.issue_date = String(date).trim();
    }
    if (updates.credential_id !== undefined || updates.credentialId !== undefined) {
      const credId =
        updates.credential_id !== undefined ? updates.credential_id : updates.credentialId;
      setFields.credential_id =
        credId && String(credId).trim() ? String(credId).trim() : null;
    }
    if (updates.credential_url !== undefined || updates.credentialUrl !== undefined) {
      const credUrl =
        updates.credential_url !== undefined ? updates.credential_url : updates.credentialUrl;
      setFields.credential_url =
        credUrl && String(credUrl).trim() ? String(credUrl).trim() : null;
    }
    if (updates.certificate_file !== undefined || updates.certificateFile !== undefined) {
      const certFile =
        updates.certificate_file !== undefined
          ? updates.certificate_file
          : updates.certificateFile;
      setFields.certificate_file =
        certFile && String(certFile).trim() ? String(certFile).trim() : null;
    }

    if (Object.keys(setFields).length === 0) {
      return this.findByIdAndUser(validId, validUserId);
    }

    const updated = await Certificate.findOneAndUpdate(
      { _id: validId, user_id: validUserId },
      { $set: setFields },
      { new: true, runValidators: true }
    );

    return updated ? updated.toJSON() : null;
  }

  static async delete(id, userId) {
    const validId = parseObjectId(id);
    const validUserId = parseObjectId(userId);
    if (!validId || !validUserId) return false;

    const result = await Certificate.deleteOne({ _id: validId, user_id: validUserId });
    return result.deletedCount > 0;
  }

  static async getPublicCertificates(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return [];

    // Explicitly exclude certificate_file so private paths are never exposed publicly
    const docs = await Certificate.find({ user_id: validUserId })
      .select('title issuing_organization issue_date credential_id credential_url created_at')
      .sort({ created_at: -1, _id: -1 });
    return docs.map((doc) => doc.toJSON());
  }

  static async countByUserId(userId) {
    const validUserId = parseObjectId(userId);
    if (!validUserId) return 0;

    return Certificate.countDocuments({ user_id: validUserId });
  }
}

module.exports = CertificateModel;
