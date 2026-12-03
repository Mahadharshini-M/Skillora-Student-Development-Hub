const { getPool } = require('../config/db');

/**
 * Mission Model - handles MySQL database operations for Weekly Missions
 */
class MissionModel {
  /**
   * Find all weekly missions belonging to a student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, is_completed, created_at, updated_at
      FROM missions
      WHERE user_id = ?
      ORDER BY created_at ASC, id ASC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows.map((row) => ({
      ...row,
      is_completed: Boolean(row.is_completed),
    }));
  }

  /**
   * Find a single mission belonging to a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, is_completed, created_at, updated_at
      FROM missions
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    if (rows.length === 0) return null;
    return {
      ...rows[0],
      is_completed: Boolean(rows[0].is_completed),
    };
  }

  /**
   * Create a new weekly mission for a student
   * @param {object} data
   * @param {number} data.userId
   * @param {string} data.title
   * @param {boolean} [data.isCompleted=false]
   * @returns {Promise<object>}
   */
  static async create({ userId, title, isCompleted = false }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const cleanTitle = title.trim();
    const [result] = await pool.query(
      'INSERT INTO missions (user_id, title, is_completed) VALUES (?, ?, ?)',
      [userId, cleanTitle, Boolean(isCompleted)]
    );

    return this.findByIdAndUser(result.insertId, userId);
  }

  /**
   * Update a weekly mission (toggle completion or rename)
   * @param {number} id
   * @param {number} userId
   * @param {object} updates
   * @returns {Promise<object|null>}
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
    if (updates.is_completed !== undefined) {
      fields.push('is_completed = ?');
      values.push(Boolean(updates.is_completed));
    }

    if (fields.length === 0) {
      return this.findByIdAndUser(id, userId);
    }

    values.push(id, userId);
    const [result] = await pool.query(
      `UPDATE missions SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
      values
    );

    if (result.affectedRows === 0) return null;
    return this.findByIdAndUser(id, userId);
  }

  /**
   * Delete a weekly mission belonging to a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const [result] = await pool.query(
      'DELETE FROM missions WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    return result.affectedRows > 0;
  }

  /**
   * Safely migrate local browser missions into MySQL without duplicating existing titles
   * @param {number} userId
   * @param {Array<{title: string, is_completed: boolean}>} missionsList
   * @returns {Promise<{inserted: number, missions: Array}>}
   */
  static async migrateBatch(userId, missionsList) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const existing = await this.findByUserId(userId);
    const existingSet = new Set(existing.map((m) => m.title.trim().toLowerCase()));

    let inserted = 0;
    for (const item of missionsList) {
      const cleanTitle = String(item.title || '').trim().slice(0, 150);
      if (!cleanTitle) continue;
      const key = cleanTitle.toLowerCase();
      if (existingSet.has(key)) continue;

      await pool.query(
        'INSERT INTO missions (user_id, title, is_completed) VALUES (?, ?, ?)',
        [userId, cleanTitle, Boolean(item.is_completed)]
      );
      existingSet.add(key);
      inserted++;
    }

    const updatedList = await this.findByUserId(userId);
    return { inserted, missions: updatedList };
  }
}

module.exports = MissionModel;
