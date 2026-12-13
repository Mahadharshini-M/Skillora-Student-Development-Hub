const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectMongoDB, getMongoStatus } = require('./config/mongodb');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const skillsRoutes = require('./routes/skillsRoutes');
const projectsRoutes = require('./routes/projectsRoutes');
const certificatesRoutes = require('./routes/certificatesRoutes');
const achievementsRoutes = require('./routes/achievementsRoutes');
const resumesRoutes = require('./routes/resumesRoutes');
const studentsRoutes = require('./routes/studentsRoutes');
const missionsRoutes = require('./routes/missionsRoutes');
const { avatarUploadDir } = require('./middleware/uploadMiddleware');
const storageService = require('./services/storageService');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Trust reverse proxy headers (Render, Railway, Netlify, Nginx) for accurate IP & HTTPS detection
app.set('trust proxy', 1);

// Enforce HTTPS in production when served behind a TLS-terminating proxy
if (NODE_ENV === 'production') {
  app.use((req, res, next) => {
    const proto = req.headers['x-forwarded-proto'];
    if (proto && proto !== 'https' && req.path !== '/api/health') {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
    return next();
  });
}

// Security HTTP Headers (Helmet)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Middleware: CORS configuration
const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:5501',
  'http://127.0.0.1:5501',
  'http://localhost:5173',
  ...envOrigins,
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like curl, server-to-server, or same-origin)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      if (NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
        return callback(null, true);
      }
      if (NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Middleware: Body Parsers (bounded payload size for API requests)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Rate Limiting: Protect authentication and API endpoints against abuse
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.RATE_LIMIT_AUTH_MAX, 10) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.RATE_LIMIT_API_MAX, 10) || 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    message: 'Too many API requests. Please try again shortly.',
  },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api', apiLimiter);

// Serve public static uploads (such as avatars; private certificates and resumes are served through authenticated APIs)
app.use('/uploads/avatars', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(avatarUploadDir), async (req, res, next) => {
  try {
    const sent = await storageService.sendStoredFile(res, {
      category: 'avatars',
      storedPath: req.path,
    });
    if (!sent) {
      return next();
    }
    return undefined;
  } catch (err) {
    return next(err);
  }
});

/**
 * Health Check Endpoint
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
  const mongoStatus = getMongoStatus();
  const isProd = NODE_ENV === 'production';

  res.status(200).json({
    status: 'ok',
    service: 'Skillora - Student Development Hub REST API',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    storage: {
      provider: storageService.getStorageMode(),
      persistentUploadDirConfigured: Boolean(process.env.UPLOAD_DIR),
    },
    database: isProd
      ? {
          connected: mongoStatus.connected,
        }
      : {
          connected: mongoStatus.connected,
          engine: 'mongodb',
          name: mongoStatus.database,
          message: mongoStatus.message,
        },
    mongodb: isProd
      ? {
          connected: mongoStatus.connected,
        }
      : {
          connected: mongoStatus.connected,
          database: mongoStatus.database,
          message: mongoStatus.message,
        },
  });
});

/**
 * Mount API Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/resumes', resumesRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/missions', missionsRoutes);

/**
 * Root Welcome Route
 */
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Skillora API Server',
    documentation: '/api/health',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      getProfile: 'GET /api/profile',
      updateProfile: 'PUT /api/profile',
      updateAvatar: 'POST /api/profile/avatar',
      getSkills: 'GET /api/skills',
      addSkill: 'POST /api/skills',
      updateSkill: 'PUT /api/skills/:id',
      deleteSkill: 'DELETE /api/skills/:id',
      getProjects: 'GET /api/projects',
      addProject: 'POST /api/projects',
      updateProject: 'PUT /api/projects/:id',
      deleteProject: 'DELETE /api/projects/:id',
      getCertificates: 'GET /api/certificates',
      addCertificate: 'POST /api/certificates',
      updateCertificate: 'PUT /api/certificates/:id',
      deleteCertificate: 'DELETE /api/certificates/:id',
      getCertificateFile: 'GET /api/certificates/:id/file',
      getAchievements: 'GET /api/achievements',
      addAchievement: 'POST /api/achievements',
      updateAchievement: 'PUT /api/achievements/:id',
      deleteAchievement: 'DELETE /api/achievements/:id',
      getResumes: 'GET /api/resumes',
      uploadResume: 'POST /api/resumes',
      setPrimaryResume: 'PUT /api/resumes/:id/primary',
      deleteResume: 'DELETE /api/resumes/:id',
      getResumeFile: 'GET /api/resumes/:id/file',
      getStudentsDirectory: 'GET /api/students',
      getPublicStudentProfile: 'GET /api/students/:id',
      getMissions: 'GET /api/missions',
      addMission: 'POST /api/missions',
      migrateMissions: 'POST /api/missions/migrate',
      updateMission: 'PUT /api/missions/:id',
      deleteMission: 'DELETE /api/missions/:id',
    },
  });
});

// Middleware: 404 & Global Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Start Server & Initialize Database
 */
async function startServer() {
  console.log(`[Skillora] Initializing backend services...`);
  await connectMongoDB();

  app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(` 🚀 Skillora Backend Server running on port ${PORT}`);
    console.log(` 🌐 Environment: ${NODE_ENV}`);
    console.log(` 🩺 Health Check: http://localhost:${PORT}/api/health`);
    console.log(` 🔐 Auth Endpoints:`);
    console.log(`    - POST http://localhost:${PORT}/api/auth/register`);
    console.log(`    - POST http://localhost:${PORT}/api/auth/login`);
    console.log(`=======================================================`);
  });
}

// Only start the server when executed directly
if (require.main === module) {
  startServer();
}

module.exports = app;
