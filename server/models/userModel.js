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

    const query = 'SELECT id, name, email, department, college, bio, avatar_initials, created_at, updated_at FROM users WHERE id = ? LIMIT 1';
    const [rows] = await pool.query(query, [id]);
    return rows.length > 0 ? rows[0] : null;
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
