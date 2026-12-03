const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Resolve persistent upload root (supports mounted persistent volumes via UPLOAD_DIR in production)
const baseUploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '../uploads');

// Ensure avatar, certificate, and resume upload directories exist
const avatarUploadDir = path.join(baseUploadDir, 'avatars');
if (!fs.existsSync(avatarUploadDir)) {
  fs.mkdirSync(avatarUploadDir, { recursive: true });
}

const certUploadDir = path.join(baseUploadDir, 'certificates');
if (!fs.existsSync(certUploadDir)) {
  fs.mkdirSync(certUploadDir, { recursive: true });
}

const resumeUploadDir = path.join(baseUploadDir, 'resumes');
if (!fs.existsSync(resumeUploadDir)) {
  fs.mkdirSync(resumeUploadDir, { recursive: true });
}

// Storage configuration for avatars
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, avatarUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const studentId = req.user && req.user.id ? req.user.id : 'unknown';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e4)}`;
    cb(null, `avatar-student-${studentId}-${uniqueSuffix}${ext}`);
  },
});

// Allowed MIME types for avatars
const allowedAvatarMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const avatarFileFilter = (req, file, cb) => {
  if (allowedAvatarMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

/**
 * Avatar upload middleware with error trapping
 */
function handleAvatarUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('application/json')) {
    return next();
  }

  const singleUpload = avatarUpload.single('avatar');
  singleUpload(req, res, err => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Image size exceeds maximum allowed limit of 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Error uploading file.',
      });
    }
    next();
  });
}

// Storage configuration for certificates
const certStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, certUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const studentId = req.user && req.user.id ? req.user.id : 'unknown';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `cert-student-${studentId}-${uniqueSuffix}${ext}`);
  },
});

// Allowed MIME types for certificates: PDF, JPG, JPEG, PNG, WebP
const allowedCertMimes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const certFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExts = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

  if (allowedCertMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only PDF, JPG, JPEG, and PNG certificate files are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

const certUpload = multer({
  storage: certStorage,
  fileFilter: certFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB maximum
  },
});

/**
 * Certificate file upload middleware with error trapping
 * Accepts either 'certificate_file' or 'file' field name
 */
function handleCertificateUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('application/json')) {
    return next();
  }

  const multiUpload = certUpload.fields([
    { name: 'certificate_file', maxCount: 1 },
    { name: 'file', maxCount: 1 },
  ]);

  multiUpload(req, res, err => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Certificate file size exceeds maximum allowed limit of 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Error uploading certificate file.',
      });
    }

    // Normalize uploaded file to req.file
    if (req.files) {
      if (req.files.certificate_file && req.files.certificate_file[0]) {
        req.file = req.files.certificate_file[0];
      } else if (req.files.file && req.files.file[0]) {
        req.file = req.files.file[0];
      }
    }

    next();
  });
}

// Storage configuration for resumes
const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumeUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const studentId = req.user && req.user.id ? req.user.id : 'unknown';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `resume-student-${studentId}-${uniqueSuffix}${ext}`);
  },
});

// Allowed MIME types and matching extensions for resumes: PDF, DOC, DOCX
const resumeMimeExtMap = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

const resumeFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimes = resumeMimeExtMap[ext];

  if (allowedMimes && allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only PDF, DOC, and DOCX resume files are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

const resumeUpload = multer({
  storage: resumeStorage,
  fileFilter: resumeFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB maximum
  },
});

/**
 * Resume file upload middleware with error trapping
 * Accepts 'resume', 'resume_file', or 'file' field name
 */
function handleResumeUpload(req, res, next) {
  const multiUpload = resumeUpload.fields([
    { name: 'resume', maxCount: 1 },
    { name: 'resume_file', maxCount: 1 },
    { name: 'file', maxCount: 1 },
  ]);

  multiUpload(req, res, err => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Resume file size exceeds maximum allowed limit of 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Error uploading resume file.',
      });
    }

    if (req.files) {
      if (req.files.resume && req.files.resume[0]) {
        req.file = req.files.resume[0];
      } else if (req.files.resume_file && req.files.resume_file[0]) {
        req.file = req.files.resume_file[0];
      } else if (req.files.file && req.files.file[0]) {
        req.file = req.files.file[0];
      }
    }

    next();
  });
}

module.exports = {
  handleAvatarUpload,
  handleCertificateUpload,
  handleResumeUpload,
  baseUploadDir,
  avatarUploadDir,
  certUploadDir,
  resumeUploadDir,
};
