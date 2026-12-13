const dns = require('dns');
const mongoose = require('mongoose');

let connectPromise = null;
let listenersBound = false;

let mongoStatus = {
  connected: false,
  database: process.env.MONGODB_DB_NAME || 'skillora_db',
  message: 'MongoDB not initialized',
  lastChecked: null,
};

/**
 * Strip credentials/hosts from error strings so secrets never appear in logs or API responses.
 */
function sanitizeMongoMessage(message) {
  return String(message || 'Unknown MongoDB error')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s'"]+/gi, '[redacted-mongodb-uri]')
    .trim();
}

/**
 * Normalize MONGODB_URI from environment without exposing its value.
 */
function resolveMongoUri() {
  let raw = String(process.env.MONGODB_URI || '').trim();
  if (!raw) return '';

  // Guard against accidental duplicate variable name or wrapping quotes in .env
  raw = raw.replace(/^MONGODB_URI\s*=\s*/i, '').replace(/^['"]|['"]$/g, '').trim();
  return raw;
}

function bindConnectionEvents() {
  if (listenersBound) return;
  listenersBound = true;

  mongoose.connection.on('connected', () => {
    const dbName =
      (mongoose.connection.db && mongoose.connection.db.databaseName) ||
      mongoose.connection.name ||
      mongoStatus.database;
    mongoStatus = {
      connected: true,
      database: dbName,
      message: 'Connected successfully to MongoDB Atlas',
      lastChecked: new Date().toISOString(),
    };
  });

  mongoose.connection.on('reconnected', () => {
    const dbName =
      (mongoose.connection.db && mongoose.connection.db.databaseName) ||
      mongoose.connection.name ||
      mongoStatus.database;
    mongoStatus = {
      connected: true,
      database: dbName,
      message: 'Reconnected to MongoDB Atlas',
      lastChecked: new Date().toISOString(),
    };
    console.log(`[MongoDB] Reconnected to database "${dbName}"`);
  });

  mongoose.connection.on('disconnected', () => {
    mongoStatus = {
      ...mongoStatus,
      connected: false,
      message: 'Disconnected from MongoDB Atlas',
      lastChecked: new Date().toISOString(),
    };
    console.warn('[MongoDB Warning] Disconnected from MongoDB Atlas');
  });

  mongoose.connection.on('error', (err) => {
    const safeMsg = sanitizeMongoMessage(err && err.message);
    mongoStatus = {
      ...mongoStatus,
      connected: mongoose.connection.readyState === 1,
      message: `MongoDB Error: ${safeMsg}`,
      lastChecked: new Date().toISOString(),
    };
    console.warn(`[MongoDB Warning] Connection error: ${safeMsg}`);
  });
}

/**
 * Connect to MongoDB Atlas once using Mongoose.
 * Reuses any active or in-flight connection to prevent duplicate pools.
 */
async function connectMongoDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectPromise) {
    return connectPromise;
  }

  const uri = resolveMongoUri();
  const targetDb = process.env.MONGODB_DB_NAME || 'skillora_db';

  if (!uri) {
    mongoStatus = {
      connected: false,
      database: targetDb,
      message: 'MONGODB_URI environment variable is not configured',
      lastChecked: new Date().toISOString(),
    };
    console.warn('[MongoDB Warning] MONGODB_URI is not set. Continuing without MongoDB connection.');
    return null;
  }

  if (!/^mongodb(\+srv)?:\/\//i.test(uri)) {
    mongoStatus = {
      connected: false,
      database: targetDb,
      message: 'MONGODB_URI format is invalid (must start with mongodb:// or mongodb+srv://)',
      lastChecked: new Date().toISOString(),
    };
    console.warn('[MongoDB Warning] Invalid MONGODB_URI scheme. Continuing without MongoDB connection.');
    return null;
  }

  bindConnectionEvents();

  // On Windows setups where Node's c-ares defaults to loopback (127.0.0.1),
  // mongodb+srv:// SRV lookups fail with querySrv ECONNREFUSED unless public DNS resolvers are set.
  if (/^mongodb\+srv:\/\//i.test(uri)) {
    const currentDns = dns.getServers();
    const onlyLoopback =
      currentDns.length === 0 ||
      currentDns.every((ip) => ip === '127.0.0.1' || ip === '::1');
    if (onlyLoopback) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
  }

  connectPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        dbName: targetDb,
        serverSelectionTimeoutMS: 10000,
      });

      const activeDb =
        (mongoose.connection.db && mongoose.connection.db.databaseName) ||
        mongoose.connection.name ||
        targetDb;

      mongoStatus = {
        connected: mongoose.connection.readyState === 1,
        database: activeDb,
        message: 'Connected successfully to MongoDB Atlas',
        lastChecked: new Date().toISOString(),
      };

      console.log(`[MongoDB] Connected to database "${activeDb}"`);
      return mongoose.connection;
    } catch (error) {
      const safeMsg = sanitizeMongoMessage(error && error.message);
      mongoStatus = {
        connected: false,
        database: targetDb,
        message: `MongoDB Connection Error: ${safeMsg}`,
        lastChecked: new Date().toISOString(),
      };
      console.warn(`[MongoDB Warning] Could not connect to MongoDB Atlas: ${safeMsg}`);
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

/**
 * Perform a harmless ping command against the connected MongoDB database.
 */
async function pingMongoDB() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('MongoDB connection is not active');
  }
  const result = await mongoose.connection.db.admin().command({ ping: 1 });
  return {
    ok: Boolean(result && result.ok === 1),
    readyState: mongoose.connection.readyState,
    database: mongoose.connection.db.databaseName,
  };
}

function getMongoStatus() {
  return {
    ...mongoStatus,
    connected: mongoose.connection.readyState === 1,
    readyState: mongoose.connection.readyState,
    lastChecked: new Date().toISOString(),
  };
}

module.exports = {
  connectMongoDB,
  pingMongoDB,
  getMongoStatus,
  mongoose,
};
