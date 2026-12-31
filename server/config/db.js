const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let memoryServer = null;

/**
 * Connects to MongoDB using MONGODB_URI if configured, or falls back to
 * a persistent local mongodb-memory-server instance for zero-config setup.
 */
async function connectDatabase() {
  const configuredUri = process.env.MONGODB_URI && process.env.MONGODB_URI.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri);
    console.log('[DB] Connected to configured MongoDB URI');
    return { mode: 'external', uri: configuredUri };
  }

  // Try connecting to a local mongod on default port first (fast check)
  const localDefaultUri = 'mongodb://127.0.0.1:27017/smartpark';
  try {
    await mongoose.connect(localDefaultUri, { serverSelectionTimeoutMS: 1500 });
    console.log('[DB] Connected to local MongoDB at 127.0.0.1:27017/smartpark');
    return { mode: 'local', uri: localDefaultUri };
  } catch {
    // Fallback to persistent mongodb-memory-server
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.mongodb-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'smartpark',
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to persistent embedded MongoDB (${dbPath})`);
    return { mode: 'embedded', uri: memUri };
  }
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDatabase, disconnectDatabase };
