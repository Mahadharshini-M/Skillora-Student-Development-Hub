const fs = require('fs');
const path = require('path');
const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');

// Resolve local upload root (supports mounted persistent disk via UPLOAD_DIR or default server/uploads/)
const baseUploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '../uploads');

const CATEGORY_DIRS = {
  avatars: path.join(baseUploadDir, 'avatars'),
  certificates: path.join(baseUploadDir, 'certificates'),
  resumes: path.join(baseUploadDir, 'resumes'),
};

const MIME_BY_EXTENSION = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

let cachedS3Client = null;
let cachedConfigSignature = '';
let injectedTestClient = null;

function ensureLocalCategoryDir(category) {
  const dir = CATEGORY_DIRS[category];
  if (!dir) {
    throw new Error(`Unsupported upload storage category: ${category}`);
  }
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getR2Config() {
  const accountId = String(process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = String(process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = String(process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = String(process.env.R2_BUCKET_NAME || '').trim();
  const customEndpoint = String(process.env.R2_ENDPOINT || '').trim();
  const endpoint = customEndpoint || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '');

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    endpoint,
  };
}

function isR2Configured() {
  const forcedProvider = String(process.env.STORAGE_PROVIDER || '').trim().toLowerCase();
  if (forcedProvider === 'local') {
    return false;
  }

  const cfg = getR2Config();
  return Boolean(cfg.bucketName && cfg.accessKeyId && cfg.secretAccessKey && cfg.endpoint);
}

function getStorageMode() {
  return injectedTestClient || isR2Configured() ? 'r2' : 'local';
}

function getS3Client() {
  if (injectedTestClient) {
    return injectedTestClient;
  }

  const cfg = getR2Config();
  if (!cfg.bucketName || !cfg.accessKeyId || !cfg.secretAccessKey || !cfg.endpoint) {
    throw new Error('Cloudflare R2 environment variables are incomplete.');
  }

  const signature = `${cfg.endpoint}|${cfg.bucketName}|${cfg.accessKeyId}`;
  if (!cachedS3Client || cachedConfigSignature !== signature) {
    cachedS3Client = new S3Client({
      region: 'auto',
      endpoint: cfg.endpoint,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
    cachedConfigSignature = signature;
  }

  return cachedS3Client;
}

/**
 * Allows automated tests to supply a mocked S3-compatible client without live R2 credentials.
 */
function setStorageClientForTesting(mockClient) {
  injectedTestClient = mockClient || null;
}

function buildUniqueFilename(prefix, studentId, originalName) {
  const ext = path.extname(String(originalName || '')).toLowerCase();
  const safeStudentId = studentId || 'unknown';
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  return `${prefix}-student-${safeStudentId}-${uniqueSuffix}${ext}`;
}

function getSafeFilename(storedPath) {
  if (!storedPath) return '';
  const cleaned = String(storedPath).split('?')[0].split('#')[0].trim();
  return path.basename(cleaned);
}

function buildObjectKey(category, storedPathOrFilename) {
  const safeName = getSafeFilename(storedPathOrFilename);
  return safeName ? `${category}/${safeName}` : '';
}

function buildStoredPath(category, filename) {
  return `/uploads/${category}/${filename}`;
}

/**
 * Persist an uploaded file buffer to Cloudflare R2 (when configured) or local disk fallback.
 */
async function saveUploadedFile({ category, prefix, studentId, file }) {
  if (!CATEGORY_DIRS[category]) {
    throw new Error(`Unsupported upload category: ${category}`);
  }
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new Error('Uploaded file buffer is missing.');
  }

  const filename = buildUniqueFilename(prefix, studentId, file.originalname);
  const storedPath = buildStoredPath(category, filename);
  const contentType =
    file.mimetype ||
    MIME_BY_EXTENSION[path.extname(filename).toLowerCase()] ||
    'application/octet-stream';

  if (getStorageMode() === 'r2') {
    const client = getS3Client();
    const { bucketName } = getR2Config();
    const key = `${category}/${filename}`;

    await client.send(
      new PutObjectCommand({
        Bucket: bucketName || 'skillora-test-bucket',
        Key: key,
        Body: file.buffer,
        ContentType: contentType,
      })
    );

    return {
      storage: 'r2',
      key,
      filename,
      storedPath,
      contentType,
      size: file.size || file.buffer.length,
    };
  }

  const targetDir = ensureLocalCategoryDir(category);
  const fullPath = path.join(targetDir, filename);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    storage: 'local',
    key: `${category}/${filename}`,
    filename,
    storedPath,
    contentType,
    size: file.size || file.buffer.length,
  };
}

async function readR2Object(category, storedPath) {
  if (getStorageMode() !== 'r2') {
    return null;
  }

  const key = buildObjectKey(category, storedPath);
  if (!key) return null;

  const client = getS3Client();
  const { bucketName } = getR2Config();

  try {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucketName || 'skillora-test-bucket',
        Key: key,
      })
    );

    if (!response || !response.Body) {
      return null;
    }

    let buffer;
    if (Buffer.isBuffer(response.Body)) {
      buffer = response.Body;
    } else if (typeof response.Body.transformToByteArray === 'function') {
      const bytes = await response.Body.transformToByteArray();
      buffer = Buffer.from(bytes);
    } else {
      const chunks = [];
      for await (const chunk of response.Body) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      buffer = Buffer.concat(chunks);
    }

    return {
      buffer,
      contentType: response.ContentType || null,
    };
  } catch (err) {
    const status = err && err.$metadata ? err.$metadata.httpStatusCode : null;
    if (err && (err.name === 'NoSuchKey' || err.Code === 'NoSuchKey' || status === 404)) {
      return null;
    }
    throw err;
  }
}

/**
 * Stream a stored file to Express HTTP response.
 * Checks local disk first (transition compatibility for existing files), then Cloudflare R2 if enabled.
 * Returns true if file was served, false if missing from both locations.
 */
async function sendStoredFile(res, {
  category,
  storedPath,
  contentType = null,
  disposition = null,
  downloadName = null,
}) {
  if (!CATEGORY_DIRS[category] || !storedPath) {
    return false;
  }

  const safeFilename = getSafeFilename(storedPath);
  if (!safeFilename) {
    return false;
  }

  const ext = path.extname(safeFilename).toLowerCase();
  const resolvedContentType =
    contentType || MIME_BY_EXTENSION[ext] || 'application/octet-stream';

  const applyHeaders = (overrideContentType = null) => {
    res.setHeader('Content-Type', overrideContentType || resolvedContentType);
    if (disposition) {
      const headerFilename = String(downloadName || safeFilename).replace(/[\r\n"]/g, '_');
      res.setHeader('Content-Disposition', `${disposition}; filename="${headerFilename}"`);
    }
  };

  // 1. Check local storage first so pre-existing local uploads continue working cleanly
  const localDir = CATEGORY_DIRS[category];
  const localPath = path.join(localDir, safeFilename);
  if (fs.existsSync(localPath)) {
    applyHeaders();
    res.sendFile(localPath);
    return true;
  }

  // 2. Fallback / cloud read from Cloudflare R2
  const r2Object = await readR2Object(category, safeFilename);
  if (!r2Object) {
    return false;
  }

  applyHeaders(contentType || r2Object.contentType);
  res.send(r2Object.buffer);
  return true;
}

/**
 * Delete a stored file from local disk and/or Cloudflare R2 (ignores missing files safely).
 */
async function deleteStoredFile(category, storedPath) {
  if (!CATEGORY_DIRS[category] || !storedPath) {
    return;
  }

  const safeFilename = getSafeFilename(storedPath);
  if (!safeFilename) {
    return;
  }

  // Delete locally if present on disk
  try {
    const localPath = path.join(CATEGORY_DIRS[category], safeFilename);
    if (fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath);
    }
  } catch (err) {
    console.warn(`[Storage Warning] Failed local file cleanup (${safeFilename}): ${err.message}`);
  }

  // Delete from Cloudflare R2 when enabled
  if (getStorageMode() === 'r2') {
    try {
      const client = getS3Client();
      const { bucketName } = getR2Config();
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucketName || 'skillora-test-bucket',
          Key: `${category}/${safeFilename}`,
        })
      );
    } catch (err) {
      const status = err && err.$metadata ? err.$metadata.httpStatusCode : null;
      if (!(err && (err.name === 'NoSuchKey' || status === 404))) {
        console.warn(`[Storage Warning] Failed R2 cleanup (${category}/${safeFilename}): ${err.message}`);
      }
    }
  }
}

module.exports = {
  baseUploadDir,
  avatarUploadDir: CATEGORY_DIRS.avatars,
  certUploadDir: CATEGORY_DIRS.certificates,
  resumeUploadDir: CATEGORY_DIRS.resumes,
  isR2Configured,
  getStorageMode,
  setStorageClientForTesting,
  buildUniqueFilename,
  buildObjectKey,
  buildStoredPath,
  saveUploadedFile,
  sendStoredFile,
  deleteStoredFile,
};
