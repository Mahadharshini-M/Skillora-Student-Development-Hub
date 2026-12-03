const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const UserModel = require('../models/userModel');
const { getDbStatus } = require('../config/db');

const BCRYPT_SALT_ROUNDS = 12;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 16)) {
    throw new Error('JWT_SECRET environment variable must be securely configured in production.');
  }
  return secret || 'skillora_default_jwt_secret_key';
}

/**
 * Generate a signed JWT token for an authenticated student
 */
function generateToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    secret,
    { expiresIn }
  );
}

/**
 * Helper to derive initials from student name
 */
function deriveInitials(name) {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Register a new student
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    // 1. Validation check
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    // 2. Database readiness check
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable. Please try again shortly.',
        details: dbStatus.message,
      });
    }

    const { name, email, password, department, college } = req.body;

    // 3. Existing user check (prevent duplicates)
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please log in instead.',
      });
    }

    // 4. Secure password hash
    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // 5. Generate initials & insert into database
    const avatarInitials = deriveInitials(name);
    const newUser = await UserModel.create({
      name,
      email,
      password: hashedPassword,
      department,
      college,
      avatarInitials,
    });

    // 6. Sign JWT token
    const token = generateToken(newUser);

    // 7. Sanitized response (never returning password or hash)
    return res.status(201).json({
      success: true,
      message: 'Student account registered successfully!',
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        department: newUser.department,
        college: newUser.college,
        avatar_initials: newUser.avatar_initials,
        profile_picture: null,
        is_public: true,
        graduation_year: null,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Log in an existing student
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    // 1. Validation check
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
        })),
      });
    }

    // 2. Database readiness check
    const dbStatus = getDbStatus();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database service is temporarily unavailable. Please try again shortly.',
        details: dbStatus.message,
      });
    }

    const { email, password } = req.body;

    // 3. Look up user by email
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Please try again.',
      });
    }

    // 4. Compare bcrypt password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password. Please try again.',
      });
    }

    // 5. Sign JWT token
    const token = generateToken(user);

    // 6. Return sanitized user profile & token
    return res.status(200).json({
      success: true,
      message: 'Login successful. Welcome back to Skillora!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        college: user.college,
        bio: user.bio,
        avatar_initials: user.avatar_initials,
        profile_picture: user.profile_picture || null,
        is_public: user.is_public !== undefined ? Boolean(user.is_public) : true,
        graduation_year: user.graduation_year || null,
        created_at: user.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get current authenticated student profile
 * GET /api/auth/me
 * Protected by authenticateToken middleware
 */
async function getMe(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Logout
 * POST /api/auth/logout
 */
async function logout(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

module.exports = {
  register,
  login,
  getMe,
  logout,
};
