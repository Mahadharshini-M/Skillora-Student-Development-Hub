const { getPool } = require('../config/db');

/**
 * Resume Model - handles MySQL database operations for student resumes
 */
class ResumeModel {
  /**
   * Find all resumes belonging to a student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, file_name, file_path, file_type, file_size, is_primary, created_at, updated_at
      FROM resumes
      WHERE user_id = ?
      ORDER BY is_primary DESC, created_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows.map((row) => ({
      ...row,
      is_primary: Boolean(row.is_primary),
    }));
  }

  /**
   * Find a single resume by ID belonging to a specific student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, file_name, file_path, file_type, file_size, is_primary, created_at, updated_at
      FROM resumes
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    if (rows.length === 0) return null;
    return {
      ...rows[0],
      is_primary: Boolean(rows[0].is_primary),
    };
  }

  /**
   * Create a new resume record for a student
   * Enforces at most one primary resume per student atomically
   * @param {object} data
   * @returns {Promise<object>}
   */
  static async create({
    userId,
    fileName,
    filePath,
    fileType,
    fileSize,
    isPrimary = false,
  }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Check existing resume count; auto-set first resume as primary
      const [existing] = await conn.query(
        'SELECT COUNT(*) as total FROM resumes WHERE user_id = ?',
        [userId]
      );
      const shouldBePrimary = existing[0].total === 0 ? true : Boolean(isPrimary);

      if (shouldBePrimary) {
        await conn.query('UPDATE resumes SET is_primary = FALSE WHERE user_id = ?', [userId]);
      }

      const insertQuery = `
        INSERT INTO resumes (user_id, file_name, file_path, file_type, file_size, is_primary)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const [result] = await conn.query(insertQuery, [
        userId,
        fileName,
        filePath,
        fileType,
        fileSize,
        shouldBePrimary,
      ]);

      await conn.commit();
      return this.findByIdAndUser(result.insertId, userId);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Set a specific resume as the primary resume for a student
   * Ensures only one primary resume exists per student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async setPrimary(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [check] = await conn.query(
        'SELECT id FROM resumes WHERE id = ? AND user_id = ? LIMIT 1',
        [id, userId]
      );
      if (check.length === 0) {
        await conn.rollback();
        return null;
      }

      await conn.query('UPDATE resumes SET is_primary = FALSE WHERE user_id = ?', [userId]);
      await conn.query('UPDATE resumes SET is_primary = TRUE WHERE id = ? AND user_id = ?', [id, userId]);

      await conn.commit();
      return this.findByIdAndUser(id, userId);
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  /**
   * Delete a resume belonging to a student
   * If the deleted resume was primary, promotes the most recent remaining resume
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        'SELECT id, is_primary FROM resumes WHERE id = ? AND user_id = ? LIMIT 1',
        [id, userId]
      );
      if (existing.length === 0) {
        await conn.rollback();
        return false;
      }

      const wasPrimary = Boolean(existing[0].is_primary);
      await conn.query('DELETE FROM resumes WHERE id = ? AND user_id = ?', [id, userId]);

      if (wasPrimary) {
        const [nextResume] = await conn.query(
          'SELECT id FROM resumes WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1',
          [userId]
        );
        if (nextResume.length > 0) {
          await conn.query('UPDATE resumes SET is_primary = TRUE WHERE id = ? AND user_id = ?', [
            nextResume[0].id,
            userId,
          ]);
        }
      }

      await conn.commit();
      return true;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
}

module.exports = ResumeModel;
