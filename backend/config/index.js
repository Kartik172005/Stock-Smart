require('dotenv').config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: toNumber(process.env.PORT, 5050),

  mongoUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stocksmart',

  jwt: {
    secret: process.env.JWT_SECRET || 'stocksmart_dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },

  marketData: {
    provider: (process.env.MARKET_DATA_PROVIDER || 'simulated').toLowerCase(),
    apiKey: process.env.MARKET_DATA_API_KEY || '',
  },

  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  initialVirtualBalance: toNumber(process.env.INITIAL_VIRTUAL_BALANCE, 100000),
};

module.exports = config;
