const { getPool } = require('../config/db');

/**
 * Student Directory & Public Profile Model
 * Strictly retrieves only public fields for students with is_public = TRUE.
 * Never selects passwords, emails, tokens, private resume paths, or private certificate files.
 */
class StudentModel {
  /**
   * Search, filter, and paginate public students in the directory
   * @param {object} options
   * @param {string} [options.search]
   * @param {string} [options.department]
   * @param {string} [options.skill]
   * @param {number} [options.page=1]
   * @param {number} [options.limit=12]
   * @returns {Promise<object>}
   */
  static async findPublicStudents({ search = '', department = '', skill = '', graduationYear = '', page = 1, limit = 12 } = {}) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (safePage - 1) * safeLimit;

    const conditions = ['u.is_public = TRUE'];
    const params = [];

    const cleanSearch = String(search || '').trim();
    if (cleanSearch) {
      const likeTerm = `%${cleanSearch}%`;
      conditions.push(`(
        u.name LIKE ?
        OR u.department LIKE ?
        OR u.college LIKE ?
        OR CAST(u.graduation_year AS CHAR) LIKE ?
        OR EXISTS (
          SELECT 1 FROM skills s
          WHERE s.user_id = u.id AND s.name LIKE ?
        )
      )`);
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const cleanDept = String(department || '').trim();
    if (cleanDept && cleanDept.toLowerCase() !== 'all' && cleanDept.toLowerCase() !== 'all students') {
      conditions.push('LOWER(u.department) LIKE LOWER(?)');
      params.push(`%${cleanDept}%`);
    }

    const cleanSkill = String(skill || '').trim();
    if (cleanSkill) {
      conditions.push(`EXISTS (
        SELECT 1 FROM skills s
        WHERE s.user_id = u.id AND LOWER(s.name) LIKE LOWER(?)
      )`);
      params.push(`%${cleanSkill}%`);
    }

    const parsedYear = parseInt(graduationYear, 10);
    if (parsedYear && parsedYear >= 1990 && parsedYear <= 2100) {
      conditions.push('u.graduation_year = ?');
      params.push(parsedYear);
    }

    const whereClause = conditions.join(' AND ');

    // Total matching count for pagination
    const countQuery = `SELECT COUNT(*) AS total FROM users u WHERE ${whereClause}`;
    const [countRows] = await pool.query(countQuery, params);
    const total = countRows[0] ? countRows[0].total : 0;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));

    // Fetch page of public student cards
    const listQuery = `
      SELECT
        u.id,
        u.name,
        u.department,
        u.college,
        u.bio,
        u.avatar_initials,
        u.profile_picture,
        u.graduation_year,
        u.created_at,
        (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id) AS projects_count,
        (SELECT COUNT(*) FROM achievements a WHERE a.user_id = u.id) AS achievements_count,
        (SELECT COUNT(*) FROM skills sk WHERE sk.user_id = u.id) AS skills_count
      FROM users u
      WHERE ${whereClause}
      ORDER BY u.created_at DESC, u.id DESC
      LIMIT ? OFFSET ?
    `;

    const [students] = await pool.query(listQuery, [...params, safeLimit, offset]);

    // Batch fetch top skills for returned students (avoids N+1 queries)
    let skillsByUser = {};
    if (students.length > 0) {
      const studentIds = students.map((s) => s.id);
      const placeholders = studentIds.map(() => '?').join(',');
      const [skillRows] = await pool.query(
        `SELECT user_id, name, category, proficiency_level, progress
         FROM skills
         WHERE user_id IN (${placeholders})
         ORDER BY progress DESC, id DESC`,
        studentIds
      );
      for (const row of skillRows) {
        if (!skillsByUser[row.user_id]) skillsByUser[row.user_id] = [];
        if (skillsByUser[row.user_id].length < 4) {
          skillsByUser[row.user_id].push(row.name);
        }
      }
    }

    const formattedStudents = students.map((s) => ({
      id: s.id,
      name: s.name,
      department: s.department,
      college: s.college,
      bio: s.bio,
      avatar_initials: s.avatar_initials,
      profile_picture: s.profile_picture,
      graduation_year: s.graduation_year || null,
      created_at: s.created_at,
      projects_count: Number(s.projects_count || 0),
      achievements_count: Number(s.achievements_count || 0),
      skills_count: Number(s.skills_count || 0),
      skills: skillsByUser[s.id] || [],
    }));

    return {
      students: formattedStudents,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
      },
    };
  }

  /**
   * Fetch aggregate public directory statistics
   * @returns {Promise<object>}
   */
  static async getDirectoryStats() {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const [[studentStats]] = await pool.query(
      'SELECT COUNT(*) AS totalStudents, COUNT(DISTINCT department) AS totalDepartments FROM users WHERE is_public = TRUE'
    );
    const [[skillStats]] = await pool.query(
      'SELECT COUNT(*) AS totalSkills FROM skills s INNER JOIN users u ON u.id = s.user_id WHERE u.is_public = TRUE'
    );
    const [[projectStats]] = await pool.query(
      'SELECT COUNT(*) AS totalProjects FROM projects p INNER JOIN users u ON u.id = p.user_id WHERE u.is_public = TRUE'
    );

    return {
      totalStudents: Number(studentStats ? studentStats.totalStudents : 0),
      totalDepartments: Number(studentStats ? studentStats.totalDepartments : 0),
      totalSkills: Number(skillStats ? skillStats.totalSkills : 0),
      totalProjects: Number(projectStats ? projectStats.totalProjects : 0),
    };
  }

  /**
   * Fetch complete public profile for a student by ID
   * Returns null if user does not exist; returns { hidden: true } if is_public = FALSE
   * @param {number} studentId
   * @returns {Promise<object|null>}
   */
  static async findPublicProfileById(studentId) {
    const pool = getPool();
    if (!pool) throw new Error('Database connection is not available');

    const [userRows] = await pool.query(
      `SELECT id, name, department, college, bio, avatar_initials, profile_picture, is_public, graduation_year, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [studentId]
    );

    if (userRows.length === 0) return null;

    const userRow = userRows[0];
    if (!userRow.is_public) {
      return { hidden: true };
    }

    const student = {
      id: userRow.id,
      name: userRow.name,
      department: userRow.department,
      college: userRow.college,
      bio: userRow.bio,
      avatar_initials: userRow.avatar_initials,
      profile_picture: userRow.profile_picture,
      graduation_year: userRow.graduation_year || null,
      created_at: userRow.created_at,
    };

    const [skills] = await pool.query(
      `SELECT id, name, category, proficiency_level, progress
       FROM skills
       WHERE user_id = ?
       ORDER BY progress DESC, id DESC`,
      [studentId]
    );

    const [projects] = await pool.query(
      `SELECT id, title, description, technologies, project_url, github_url, status, created_at
       FROM projects
       WHERE user_id = ?
       ORDER BY updated_at DESC, id DESC`,
      [studentId]
    );

    const [certificates] = await pool.query(
      `SELECT id, title, issuing_organization, issue_date, credential_id, credential_url, created_at
       FROM certificates
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
      [studentId]
    );

    const [achievements] = await pool.query(
      `SELECT id, title, description, category, achievement_date, issuing_organization, credential_url, created_at
       FROM achievements
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC`,
      [studentId]
    );

    return {
      hidden: false,
      student,
      skills,
      projects,
      certificates,
      achievements,
      counts: {
        skills: skills.length,
        projects: projects.length,
        certificates: certificates.length,
        achievements: achievements.length,
      },
    };
  }
}

module.exports = StudentModel;
