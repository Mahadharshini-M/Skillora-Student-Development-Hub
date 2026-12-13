const multer = require('multer');
const path = require('path');
const {
  baseUploadDir,
  avatarUploadDir,
  certUploadDir,
  resumeUploadDir,
} = require('../services/storageService');

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Store parsed upload buffers in memory first so storageService writes directly to R2 or local disk
const memoryStorage = multer.memoryStorage();

function createUploadMiddleware({
  multerInstance,
  fieldNames,
  skipJson = false,
  sizeErrorMessage,
  fallbackErrorMessage,
}) {
  const uploadHandler = fieldNames.length === 1 && fieldNames[0] === 'avatar'
    ? multerInstance.single('avatar')
    : multerInstance.fields(fieldNames.map((name) => ({ name, maxCount: 1 })));

  return (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (skipJson && contentType.includes('application/json')) {
      return next();
    }

    uploadHandler(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: sizeErrorMessage,
          });
        }
        return res.status(400).json({
          success: false,
          message: `Upload error: ${err.message}`,
        });
      }

      if (err) {
        return res.status(err.statusCode || 400).json({
          success: false,
          message: err.message || fallbackErrorMessage,
        });
      }

      // Normalize multi-field uploads onto req.file
      if (!req.file && req.files) {
        for (const name of fieldNames) {
          if (req.files[name] && req.files[name][0]) {
            req.file = req.files[name][0];
            break;
          }
        }
      }

      return next();
    });
  };
}

// 1. Avatar upload configuration
const avatarMimeExtMap = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.gif': ['image/gif'],
};

const avatarUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = avatarMimeExtMap[ext];
    if (allowedMimes && allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    const error = new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.');
    error.statusCode = 400;
    return cb(error, false);
  },
});

const handleAvatarUpload = createUploadMiddleware({
  multerInstance: avatarUpload,
  fieldNames: ['avatar'],
  skipJson: true,
  sizeErrorMessage: 'Image size exceeds maximum allowed limit of 5 MB.',
  fallbackErrorMessage: 'Error uploading file.',
});

// 2. Certificate upload configuration
const certMimeExtMap = {
  '.pdf': ['application/pdf'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
};

const certUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = certMimeExtMap[ext];
    if (allowedMimes && allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    const error = new Error('Invalid file type. Only PDF, JPG, JPEG, PNG, and WebP certificate files are allowed.');
    error.statusCode = 400;
    return cb(error, false);
  },
});

const handleCertificateUpload = createUploadMiddleware({
  multerInstance: certUpload,
  fieldNames: ['certificate_file', 'file'],
  skipJson: true,
  sizeErrorMessage: 'Certificate file size exceeds maximum allowed limit of 5 MB.',
  fallbackErrorMessage: 'Error uploading certificate file.',
});

// 3. Resume upload configuration
const resumeMimeExtMap = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
};

const resumeUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = resumeMimeExtMap[ext];
    if (allowedMimes && allowedMimes.includes(file.mimetype)) {
      return cb(null, true);
    }
    const error = new Error('Invalid file type. Only PDF, DOC, and DOCX resume files are allowed.');
    error.statusCode = 400;
    return cb(error, false);
  },
});

const handleResumeUpload = createUploadMiddleware({
  multerInstance: resumeUpload,
  fieldNames: ['resume', 'resume_file', 'file'],
  skipJson: false,
  sizeErrorMessage: 'Resume file size exceeds maximum allowed limit of 5 MB.',
  fallbackErrorMessage: 'Error uploading resume file.',
});

module.exports = {
  handleAvatarUpload,
  handleCertificateUpload,
  handleResumeUpload,
  baseUploadDir,
  avatarUploadDir,
  certUploadDir,
  resumeUploadDir,
};
