const { getPool, getDbStatus } = require('../config/db');

/**
 * User Model - handles database interactions for users table
 */
class UserModel {
  /**
   * Find a user by their email address
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  static async findByEmail(email) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const query = 'SELECT * FROM users WHERE email = ? LIMIT 1';
    const [rows] = await pool.query(query, [email.toLowerCase().trim()]);
    return rows.length > 0 ? rows[0] : null;
  }

  /**
   * Find a user by their ID
   * @param {number} id
   * @returns {Promise<object|null>}
   */
  static async findById(id) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const query = 'SELECT id, name, email, department, college, bio, avatar_initials, profile_picture, is_public, graduation_year, created_at, updated_at FROM users WHERE id = ? LIMIT 1';
    const [rows] = await pool.query(query, [id]);
    if (rows.length === 0) return null;
    return {
      ...rows[0],
      is_public: rows[0].is_public !== undefined ? Boolean(rows[0].is_public) : true,
      graduation_year: rows[0].graduation_year || null,
    };
  }

  /**
   * Check whether a user exists and whether their profile is public
   * @param {number} id
   * @returns {Promise<{id: number, is_public: boolean}|null>}
   */
  static async findPublicStatus(id) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const query = 'SELECT id, is_public FROM users WHERE id = ? LIMIT 1';
    const [rows] = await pool.query(query, [id]);
    if (rows.length === 0) return null;
    return {
      id: rows[0].id,
      is_public: rows[0].is_public !== undefined ? Boolean(rows[0].is_public) : true,
    };
  }

  /**
   * Update student profile information
   * @param {number} id
   * @param {object} profileData
   * @param {string} profileData.name
   * @param {string} [profileData.department]
   * @param {string} [profileData.college]
   * @param {string} [profileData.bio]
   * @param {string} [profileData.avatarInitials]
   * @param {boolean} [profileData.isPublic]
   * @param {number|null} [profileData.graduationYear]
   * @returns {Promise<object>} Updated user record
   */
  static async updateProfile(id, { name, department, college, bio, avatarInitials, isPublic, graduationYear }) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const cleanName = name.trim();
    const userDept = department !== undefined ? department.trim() : 'Information Technology';
    const userCollege = college !== undefined ? college.trim() : 'Skillora Academy';
    const userBio = bio !== undefined ? bio.trim() : null;
    const initials = avatarInitials || cleanName.split(/\s+/).slice(0, 2).map(n => n[0] || '').join('').toUpperCase() || 'ST';

    const sets = ['name = ?', 'department = ?', 'college = ?', 'bio = ?', 'avatar_initials = ?'];
    const params = [cleanName, userDept, userCollege, userBio, initials];

    if (isPublic !== undefined) {
      sets.push('is_public = ?');
      params.push(Boolean(isPublic));
    }

    if (graduationYear !== undefined) {
      sets.push('graduation_year = ?');
      params.push(graduationYear === null || graduationYear === '' ? null : parseInt(graduationYear, 10));
    }

    params.push(id);
    const updateQuery = `UPDATE users SET ${sets.join(', ')} WHERE id = ?`;
    await pool.query(updateQuery, params);

    return this.findById(id);
  }

  /**
   * Update student profile picture
   * @param {number} id
   * @param {string} profilePictureUrl
   * @returns {Promise<object>} Updated user record
   */
  static async updateAvatar(id, profilePictureUrl) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const updateQuery = 'UPDATE users SET profile_picture = ? WHERE id = ?';
    await pool.query(updateQuery, [profilePictureUrl, id]);

    return this.findById(id);
  }

  /**
   * Create a new student user
   * @param {object} userData
   * @param {string} userData.name
   * @param {string} userData.email
   * @param {string} userData.password (pre-hashed)
   * @param {string} [userData.department]
   * @param {string} [userData.college]
   * @param {string} [userData.avatarInitials]
   * @returns {Promise<object>} Created user record without password
   */
  static async create({ name, email, password, department, college, avatarInitials }) {
    const pool = getPool();
    if (!pool) {
      throw new Error('Database connection is not available');
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = name.trim();
    const userDept = department ? department.trim() : 'Information Technology';
    const userCollege = college ? college.trim() : 'Skillora Academy';
    const initials = avatarInitials || cleanName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'ST';

    const insertQuery = `
      INSERT INTO users (name, email, password, department, college, avatar_initials)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(insertQuery, [
      cleanName,
      cleanEmail,
      password,
      userDept,
      userCollege,
      initials,
    ]);

    return {
      id: result.insertId,
      name: cleanName,
      email: cleanEmail,
      department: userDept,
      college: userCollege,
      avatar_initials: initials,
    };
  }
}

module.exports = UserModel;
