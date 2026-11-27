const { getPool } = require('../config/db');

/**
 * Certificate Model - handles MySQL database operations for student certificates
 */
class CertificateModel {
  /**
   * Find all certificates belonging to a student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, issuing_organization, issue_date, credential_id, credential_url, certificate_file, created_at, updated_at
      FROM certificates
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Find a single certificate by ID belonging to a specific student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, issuing_organization, issue_date, credential_id, credential_url, certificate_file, created_at, updated_at
      FROM certificates
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Create a new certificate for a student
   * @param {object} certData
   * @param {number} certData.userId
   * @param {string} certData.title
   * @param {string} certData.issuingOrganization
   * @param {string} certData.issueDate
   * @param {string} [certData.credentialId]
   * @param {string} [certData.credentialUrl]
   * @param {string} [certData.certificateFile]
   * @returns {Promise<object>} Created certificate
   */
  static async create({
    userId,
    title,
    issuingOrganization,
    issueDate,
    credentialId = null,
    credentialUrl = null,
    certificateFile = null,
  }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const cleanTitle = title.trim();
    const cleanOrg = issuingOrganization.trim();
    const cleanDate = issueDate.trim();
    const cleanCredId = credentialId && credentialId.trim() ? credentialId.trim() : null;
    const cleanCredUrl = credentialUrl && credentialUrl.trim() ? credentialUrl.trim() : null;
    const cleanFile = certificateFile && certificateFile.trim() ? certificateFile.trim() : null;

    const query = `
      INSERT INTO certificates (user_id, title, issuing_organization, issue_date, credential_id, credential_url, certificate_file)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      userId,
      cleanTitle,
      cleanOrg,
      cleanDate,
      cleanCredId,
      cleanCredUrl,
      cleanFile,
    ]);

    return this.findByIdAndUser(result.insertId, userId);
  }

  /**
   * Update an existing certificate belonging to a student
   * @param {number} id
   * @param {number} userId
   * @param {object} updates
   * @returns {Promise<object|null>} Updated certificate
   */
  static async update(id, userId, updates) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const fields = [];
    const values = [];

    if (updates.title !== undefined) {
      fields.push('title = ?');
      values.push(updates.title.trim());
    }
    if (updates.issuing_organization !== undefined || updates.issuingOrganization !== undefined) {
      const org = updates.issuing_organization !== undefined ? updates.issuing_organization : updates.issuingOrganization;
      fields.push('issuing_organization = ?');
      values.push(org.trim());
    }
    if (updates.issue_date !== undefined || updates.issueDate !== undefined) {
      const date = updates.issue_date !== undefined ? updates.issue_date : updates.issueDate;
      fields.push('issue_date = ?');
      values.push(date.trim());
    }
    if (updates.credential_id !== undefined || updates.credentialId !== undefined) {
      const credId = updates.credential_id !== undefined ? updates.credential_id : updates.credentialId;
      fields.push('credential_id = ?');
      values.push(credId && credId.trim() ? credId.trim() : null);
    }
    if (updates.credential_url !== undefined || updates.credentialUrl !== undefined) {
      const credUrl = updates.credential_url !== undefined ? updates.credential_url : updates.credentialUrl;
      fields.push('credential_url = ?');
      values.push(credUrl && credUrl.trim() ? credUrl.trim() : null);
    }
    if (updates.certificate_file !== undefined || updates.certificateFile !== undefined) {
      const certFile = updates.certificate_file !== undefined ? updates.certificate_file : updates.certificateFile;
      fields.push('certificate_file = ?');
      values.push(certFile && certFile.trim() ? certFile.trim() : null);
    }

    if (fields.length === 0) {
      return this.findByIdAndUser(id, userId);
    }

    values.push(id, userId);
    const query = `
      UPDATE certificates
      SET ${fields.join(', ')}
      WHERE id = ? AND user_id = ?
    `;

    const [result] = await pool.query(query, values);
    if (result.affectedRows === 0) return null;

    return this.findByIdAndUser(id, userId);
  }

  /**
   * Delete a certificate belonging to a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'DELETE FROM certificates WHERE id = ? AND user_id = ?';
    const [result] = await pool.query(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get public certificates for portfolio showcase
   * Only returns public credential data, never exposing private server file paths
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async getPublicCertificates(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, title, issuing_organization, issue_date, credential_id, credential_url, created_at
      FROM certificates
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Count total certificates for a student
   * @param {number} userId
   * @returns {Promise<number>}
   */
  static async countByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'SELECT COUNT(*) as count FROM certificates WHERE user_id = ?';
    const [rows] = await pool.query(query, [userId]);
    return rows[0] ? rows[0].count : 0;
  }
}

module.exports = CertificateModel;
