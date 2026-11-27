const { getPool } = require('../config/db');

/**
 * Project Model - handles MySQL database operations for student projects
 */
class ProjectModel {
  /**
   * Find all projects belonging to a student
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async findByUserId(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, description, technologies, project_url, github_url, status, created_at, updated_at
      FROM projects
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }

  /**
   * Find a single project by ID belonging to a specific student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<object|null>}
   */
  static async findByIdAndUser(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, user_id, title, description, technologies, project_url, github_url, status, created_at, updated_at
      FROM projects
      WHERE id = ? AND user_id = ?
      LIMIT 1
    `;
    const [rows] = await pool.query(query, [id, userId]);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Create a new project for a student
   * @param {object} projectData
   * @param {number} projectData.userId
   * @param {string} projectData.title
   * @param {string} [projectData.description]
   * @param {string} [projectData.technologies]
   * @param {string} [projectData.projectUrl]
   * @param {string} [projectData.githubUrl]
   * @param {string} [projectData.status]
   * @returns {Promise<object>} Created project
   */
  static async create({
    userId,
    title,
    description = '',
    technologies = '',
    projectUrl = null,
    githubUrl = null,
    status = 'In Progress',
  }) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const cleanTitle = title.trim();
    const cleanDesc = description ? description.trim() : null;
    const cleanTech = technologies ? technologies.trim() : null;
    const cleanProjectUrl = projectUrl && projectUrl.trim() ? projectUrl.trim() : null;
    const cleanGithubUrl = githubUrl && githubUrl.trim() ? githubUrl.trim() : null;
    const cleanStatus = ['In Progress', 'Completed', 'Planned'].includes(status)
      ? status
      : 'In Progress';

    const query = `
      INSERT INTO projects (user_id, title, description, technologies, project_url, github_url, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(query, [
      userId,
      cleanTitle,
      cleanDesc,
      cleanTech,
      cleanProjectUrl,
      cleanGithubUrl,
      cleanStatus,
    ]);

    return this.findByIdAndUser(result.insertId, userId);
  }

  /**
   * Update an existing project belonging to a student
   * @param {number} id
   * @param {number} userId
   * @param {object} updates
   * @returns {Promise<object|null>} Updated project
   */
  static async update(id, userId, updates) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const existing = await this.findByIdAndUser(id, userId);
    if (!existing) return null;

    const newTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
    const newDesc = updates.description !== undefined ? (updates.description ? updates.description.trim() : null) : existing.description;
    const newTech = updates.technologies !== undefined ? (updates.technologies ? updates.technologies.trim() : null) : existing.technologies;
    const newProjectUrl = updates.project_url !== undefined ? (updates.project_url ? updates.project_url.trim() : null) : existing.project_url;
    const newGithubUrl = updates.github_url !== undefined ? (updates.github_url ? updates.github_url.trim() : null) : existing.github_url;
    const newStatus = updates.status !== undefined && ['In Progress', 'Completed', 'Planned'].includes(updates.status)
      ? updates.status
      : existing.status;

    const query = `
      UPDATE projects
      SET title = ?, description = ?, technologies = ?, project_url = ?, github_url = ?, status = ?
      WHERE id = ? AND user_id = ?
    `;
    await pool.query(query, [
      newTitle,
      newDesc,
      newTech,
      newProjectUrl,
      newGithubUrl,
      newStatus,
      id,
      userId,
    ]);

    return this.findByIdAndUser(id, userId);
  }

  /**
   * Delete a project belonging to a student
   * @param {number} id
   * @param {number} userId
   * @returns {Promise<boolean>}
   */
  static async delete(id, userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = 'DELETE FROM projects WHERE id = ? AND user_id = ?';
    const [result] = await pool.query(query, [id, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Retrieve public projects for showcase
   * @param {number} userId
   * @returns {Promise<Array>}
   */
  static async getPublicProjects(userId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const query = `
      SELECT id, title, description, technologies, project_url, github_url, status, updated_at
      FROM projects
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
    `;
    const [rows] = await pool.query(query, [userId]);
    return rows;
  }
}

module.exports = ProjectModel;
