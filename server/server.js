const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { initDatabase, getDbStatus } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const skillsRoutes = require('./routes/skillsRoutes');
const projectsRoutes = require('./routes/projectsRoutes');
const certificatesRoutes = require('./routes/certificatesRoutes');
const achievementsRoutes = require('./routes/achievementsRoutes');
const resumesRoutes = require('./routes/resumesRoutes');
const studentsRoutes = require('./routes/studentsRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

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

// Middleware: Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve public static uploads (such as avatars; private certificates and resumes are served through authenticated APIs)
app.use('/uploads/avatars', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(path.join(__dirname, 'uploads/avatars')));

/**
 * Health Check Endpoint
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
  const dbStatus = getDbStatus();

  res.status(200).json({
    status: 'ok',
    service: 'Skillora - Student Development Hub REST API',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      connected: dbStatus.connected,
      name: dbStatus.database,
      host: dbStatus.host,
      port: dbStatus.port,
      message: dbStatus.message,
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
  await initDatabase();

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
