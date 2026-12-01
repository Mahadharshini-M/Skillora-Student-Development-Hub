const { getPool } = require('../config/db');

/**
 * Achievement Model - handles MySQL database operations for student achievements
 */
class AchievementModel {
  /**
   * Find all achievements belonging to a student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, description, category, achievement_date, issuing_organization, credential_url, created_at, updated_at
      FROM achievements
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Find a single achievement by ID belonging to a specific student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, description, category, achievement_date, issuing_organization, credential_url, created_at, updated_at
      FROM achievements
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Create a new achievement for a student
   * @param {object} achData
   * @param {number} achData.userId
   * @param {string} achData.title
   * @param {string} [achData.description]
   * @param {string} achData.category
   * @param {string} achData.achievementDate
   * @param {string} [achData.issuingOrganization]
   * @param {string} [achData.credentialUrl]
   * @returns {Promise<object>} Created achievement
   */
  static async create({
    userId,
    title,
    description = '',
    category,
    achievementDate,
    issuingOrganization = null,
    credentialUrl = null,
  }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const cleanTitle = title.trim();
    const cleanDesc = description && description.trim() ? description.trim() : null;
    const cleanCategory = category.trim();
    const cleanDate = achievementDate.trim();
    const cleanOrg = issuingOrganization && issuingOrganization.trim() ? issuingOrganization.trim() : null;
    const cleanUrl = credentialUrl && credentialUrl.trim() ? credentialUrl.trim() : null;

    const query = `
      INSERT INTO achievements (user_id, title, description, category, achievement_date, issuing_organization, credential_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      userId,
      cleanTitle,
      cleanDesc,
      cleanCategory,
      cleanDate,
      cleanOrg,
      cleanUrl,
    ]);

    return this.findByIdAndUser(result.insertId, userId);
  }

  /**
   * Update an existing achievement belonging to a student
   * @param {number} id
   * @param {number} userId
   * @param {object} updates
   * @returns {Promise<object|null>} Updated achievement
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
    if (updates.description !== undefined) {
      const desc = updates.description && updates.description.trim() ? updates.description.trim() : null;
      fields.push('description = ?');
      values.push(desc);
    }
    if (updates.category !== undefined) {
      fields.push('category = ?');
      values.push(updates.category.trim());
    }
    if (updates.achievement_date !== undefined || updates.achievementDate !== undefined) {
      const date = updates.achievement_date !== undefined ? updates.achievement_date : updates.achievementDate;
      fields.push('achievement_date = ?');
      values.push(date.trim());
    }
    if (updates.issuing_organization !== undefined || updates.issuingOrganization !== undefined) {
      const org = updates.issuing_organization !== undefined ? updates.issuing_organization : updates.issuingOrganization;
      fields.push('issuing_organization = ?');
      values.push(org && org.trim() ? org.trim() : null);
    }
    if (updates.credential_url !== undefined || updates.credentialUrl !== undefined) {
      const url = updates.credential_url !== undefined ? updates.credential_url : updates.credentialUrl;
      fields.push('credential_url = ?');
      values.push(url && url.trim() ? url.trim() : null);
    }

    if (fields.length === 0) {
      return this.findByIdAndUser(id, userId);
    }

    values.push(id, userId);
    const query = `
      UPDATE achievements
      SET ${fields.join(', ')}
      WHERE id = ? AND user_id = ?
    `;

    const [result] = await pool.query(query, values);
    if (result.affectedRows === 0) return null;

    return this.findByIdAndUser(id, userId);
  }

  /**
   * Delete an achievement belonging to a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'DELETE FROM achievements WHERE id = ? AND user_id = ?';
    const [result] = await pool.query(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get public achievements for portfolio showcase
   * Returns only safe public achievement details
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async getPublicAchievements(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, title, description, category, achievement_date, issuing_organization, credential_url, created_at
      FROM achievements
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Count total achievements for a student
   * @param {number} userId
   * @returns {Promise<number>}
   */
  static async countByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'SELECT COUNT(*) as count FROM achievements WHERE user_id = ?';
    const [rows] = await pool.query(query, [userId]);
    return rows[0] ? rows[0].count : 0;
  }
}

module.exports = AchievementModel;
