const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure avatar upload directory exists
const uploadDir = path.join(__dirname, '../uploads/avatars');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const studentId = req.user && req.user.id ? req.user.id : 'unknown';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e4)}`;
    cb(null, `avatar-student-${studentId}-${uniqueSuffix}${ext}`);
  },
});

// Allowed MIME types
const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// File filter validation
const fileFilter = (req, file, cb) => {
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

// 5 MB maximum file size
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

/**
 * Avatar upload middleware with error trapping
 */
function handleAvatarUpload(req, res, next) {
  // If Content-Type is application/json (e.g. data URL or URL string), pass through
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('application/json')) {
    return next();
  }

  const singleUpload = upload.single('avatar');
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

module.exports = {
  handleAvatarUpload,
};
