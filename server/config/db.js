const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

let pool = null;
let dbStatus = {
  connected: false,
  message: 'Database not initialized',
  database: process.env.DB_NAME || 'skillora_db',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  lastChecked: null,
};

/**
 * Initialize MySQL database and create connection pool
 */
async function initDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306', 10);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'skillora_db';

  try {
    // 1. Test basic server connectivity without database
    const initialConn = await mysql.createConnection({
      host,
      port,
      user,
      password,
      connectTimeout: 5000,
    });

    // 2. Safely create database if it does not exist (never overwrite existing data)
    await initialConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await initialConn.end();

    // 3. Create production-ready connection pool
    pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 5000,
    });

    // 4. Create users table for authentication and profile management if it doesn't exist
    const createUsersTableQuery = `
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(191) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        department VARCHAR(100) DEFAULT 'Information Technology',
        college VARCHAR(150) DEFAULT 'Skillora Academy',
        bio TEXT DEFAULT NULL,
        avatar_initials VARCHAR(10) DEFAULT 'ST',
        profile_picture VARCHAR(255) DEFAULT NULL,
        is_public BOOLEAN NOT NULL DEFAULT TRUE,
        graduation_year SMALLINT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createUsersTableQuery);

    // 5. Ensure profile_picture, is_public, and graduation_year columns exist (backward-compatible migrations)
    const [columns] = await pool.query("SHOW COLUMNS FROM users LIKE 'profile_picture'");
    if (columns.length === 0) {
      await pool.query("ALTER TABLE users ADD COLUMN profile_picture VARCHAR(255) DEFAULT NULL AFTER avatar_initials");
      console.log('[MySQL] Added profile_picture column to users table');
    }

    const [isPublicColumns] = await pool.query("SHOW COLUMNS FROM users LIKE 'is_public'");
    if (isPublicColumns.length === 0) {
      await pool.query("ALTER TABLE users ADD COLUMN is_public BOOLEAN NOT NULL DEFAULT TRUE AFTER profile_picture");
      console.log('[MySQL] Added is_public column to users table');
    }

    const [gradYearColumns] = await pool.query("SHOW COLUMNS FROM users LIKE 'graduation_year'");
    if (gradYearColumns.length === 0) {
      await pool.query("ALTER TABLE users ADD COLUMN graduation_year SMALLINT DEFAULT NULL AFTER is_public");
      console.log('[MySQL] Added graduation_year column to users table');
    }

    // 6. Create skills table for Skills Matrix Management (Stage 5)
    const createSkillsTableQuery = `
      CREATE TABLE IF NOT EXISTS skills (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(120) NOT NULL,
        category VARCHAR(80) NOT NULL,
        proficiency_level ENUM('Beginner', 'Intermediate', 'Advanced') DEFAULT 'Beginner',
        progress INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_skills_user_id (user_id),
        UNIQUE KEY uq_user_skill_name (user_id, name),
        CONSTRAINT fk_skills_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createSkillsTableQuery);

    // 7. Create projects table for Student Projects Management (Stage 6)
    const createProjectsTableQuery = `
      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(150) NOT NULL,
        description TEXT DEFAULT NULL,
        technologies VARCHAR(255) DEFAULT NULL,
        project_url VARCHAR(255) DEFAULT NULL,
        github_url VARCHAR(255) DEFAULT NULL,
        status ENUM('In Progress', 'Completed', 'Planned') DEFAULT 'In Progress',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_projects_user_id (user_id),
        CONSTRAINT fk_projects_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createProjectsTableQuery);

    // 8. Create certificates table for Certificates Management (Stage 7)
    const createCertificatesTableQuery = `
      CREATE TABLE IF NOT EXISTS certificates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(150) NOT NULL,
        issuing_organization VARCHAR(150) NOT NULL,
        issue_date VARCHAR(50) NOT NULL,
        credential_id VARCHAR(100) DEFAULT NULL,
        credential_url VARCHAR(255) DEFAULT NULL,
        certificate_file VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_certificates_user_id (user_id),
        CONSTRAINT fk_certificates_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createCertificatesTableQuery);

    // 9. Create achievements table for Achievements Management (Stage 8)
    const createAchievementsTableQuery = `
      CREATE TABLE IF NOT EXISTS achievements (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(150) NOT NULL,
        description TEXT DEFAULT NULL,
        category VARCHAR(50) NOT NULL,
        achievement_date VARCHAR(50) NOT NULL,
        issuing_organization VARCHAR(150) DEFAULT NULL,
        credential_url VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_achievements_user_id (user_id),
        CONSTRAINT fk_achievements_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createAchievementsTableQuery);

    // 10. Create resumes table for Resume Management (Stage 9)
    const createResumesTableQuery = `
      CREATE TABLE IF NOT EXISTS resumes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(255) NOT NULL,
        file_type VARCHAR(120) NOT NULL,
        file_size INT NOT NULL,
        is_primary BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_resumes_user_id (user_id),
        CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;

    await pool.query(createResumesTableQuery);

    dbStatus = {
      connected: true,
      message: 'Connected successfully to MySQL',
      database,
      host,
      port,
      lastChecked: new Date().toISOString(),
    };

    console.log(`[MySQL] Connected to database "${database}" at ${host}:${port}`);
    return pool;
  } catch (error) {
    dbStatus = {
      connected: false,
      message: `MySQL Connection Error: ${error.message}`,
      database,
      host,
      port,
      lastChecked: new Date().toISOString(),
      code: error.code || 'UNKNOWN_ERROR',
    };

    console.warn(`[MySQL Warning] Could not connect to MySQL: ${error.message}`);
    console.warn(`[MySQL Warning] Backend is running in resilient mode. Database-dependent endpoints will return 503 until MySQL credentials are configured.`);
    return null;
  }
}

/**
 * Get active connection pool
 */
function getPool() {
  return pool;
}

/**
 * Get current database status
 */
function getDbStatus() {
  return { ...dbStatus, lastChecked: new Date().toISOString() };
}

module.exports = {
  initDatabase,
  getPool,
  getDbStatus,
};
