const mongoose = require('mongoose');
const config = require('./index');

/**
 * Connect to MongoDB (Atlas or a local mongod instance).
 * Retries a few times so a slow local database does not crash the API on boot.
 */
async function connectDB(retries = 5, delayMs = 2000) {
  mongoose.set('strictQuery', true);

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const conn = await mongoose.connect(config.mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      // eslint-disable-next-line no-console
      console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(`[db] Connection attempt ${attempt}/${retries} failed: ${error.message}`);
      if (attempt === retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  return null;
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
