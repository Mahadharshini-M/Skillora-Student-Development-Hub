const { getPool } = require('../config/db');

/**
 * Skill Model - handles MySQL operations for student skills
 */
class SkillModel {
  /**
   * Find all skills belonging to a specific student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, name, category, proficiency_level, progress, created_at, updated_at
      FROM skills
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Find a specific skill by ID belonging to a specific student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, name, category, proficiency_level, progress, created_at, updated_at
      FROM skills
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Find a skill by name belonging to a student (case-insensitive duplicate check)
   * @param {string} name
   * @param {number} userId
   * @param {number} [excludeId]
   * @returns {Promise<object|null>}
   */
  static async findByNameAndUser(name, userId, excludeId = null) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    let query = `
      SELECT id, user_id, name, category, proficiency_level, progress
      FROM skills
      WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) AND user_id = ?
    `;
    const params = [name, userId];

    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }

    query += ' LIMIT 1';
    const [rows] = await pool.query(query, params);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Create a new skill for a student
   * @param {object} skillData
   * @param {number} skillData.userId
   * @param {string} skillData.name
   * @param {string} skillData.category
   * @param {string} [skillData.proficiencyLevel]
   * @param {number} [skillData.progress]
   * @returns {Promise<object>} Created skill
   */
  static async create({ userId, name, category, proficiencyLevel = 'Beginner', progress = 0 }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const cleanName = name.trim();
    const cleanCategory = category.trim();
    const cleanLevel = ['Beginner', 'Intermediate', 'Advanced'].includes(proficiencyLevel)
      ? proficiencyLevel
      : 'Beginner';
    const cleanProgress = Math.max(0, Math.min(100, parseInt(progress, 10) || 0));

    const query = `
      INSERT INTO skills (user_id, name, category, proficiency_level, progress)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      userId,
      cleanName,
      cleanCategory,
      cleanLevel,
      cleanProgress,
    ]);

    return this.findByIdAndUser(result.insertId, userId);
  }

  /**
   * Update an existing skill for a student
   * @param {number} id
   * @param {number} userId
   * @param {object} updates
   * @returns {Promise<object|null>} Updated skill
   */
  static async update(id, userId, updates) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const existing = await this.findByIdAndUser(id, userId);
    if (!existing) return null;

    const newName = updates.name !== undefined ? updates.name.trim() : existing.name;
    const newCategory = updates.category !== undefined ? updates.category.trim() : existing.category;
    const newLevel = updates.proficiency_level !== undefined && ['Beginner', 'Intermediate', 'Advanced'].includes(updates.proficiency_level)
      ? updates.proficiency_level
      : existing.proficiency_level;
    const newProgress = updates.progress !== undefined
      ? Math.max(0, Math.min(100, parseInt(updates.progress, 10) || 0))
      : existing.progress;

    const query = `
      UPDATE skills
      SET name = ?, category = ?, proficiency_level = ?, progress = ?
      WHERE id = ? AND user_id = ?
    `;
    await pool.query(query, [newName, newCategory, newLevel, newProgress, id, userId]);

    return this.findByIdAndUser(id, userId);
  }

  /**
   * Delete a skill for a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'DELETE FROM skills WHERE id = ? AND user_id = ?';
    const [result] = await pool.query(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Compute aggregate metrics for a student's skills
   * @param {number} userId
   * @returns {Promise<object>}
   */
  static async getStats(userId) {
    const skills = await this.findByUserId(userId);
    const total = skills.length;
    const averageProgress = total > 0
      ? Math.round(skills.reduce((sum, s) => sum + (s.progress || 0), 0) / total)
      : 0;

    const categoryMap = {};
    skills.forEach(s => {
      categoryMap[s.category] = (categoryMap[s.category] || 0) + 1;
    });

    return {
      total,
      averageProgress,
      categories: categoryMap,
    };
  }
}

module.exports = SkillModel;
