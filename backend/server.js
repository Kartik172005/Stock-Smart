/**
 * StockSmart API server
 * ------------------------------------------------------------------
 * Educational VIRTUAL stock market simulator. This API never executes real
 * trades, never holds real money and must never be connected to a broker.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config');
const { connectDB } = require('./config/db');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');
const { apiLimiter } = require('./middleware/rateLimit');
const marketData = require('./services/marketData');

const app = express();

// Render / Vercel style deployments terminate TLS upstream.
app.set('trust proxy', 1);

/* ------------------------------- Security ------------------------------- */
app.use(
  helmet({
    contentSecurityPolicy: false, // SPA + Google scripts need a relaxed CSP
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const corsOptions = {
  origin(origin, callback) {
    // Allow same-origin / server-to-server calls, the configured client, and
    // any local dev origin. Vite auto-increments its port (5173 -> 5174 -> ...)
    // when the default is busy, so a fixed port list breaks the app silently.
    const allowed = [config.clientUrl, 'http://localhost:5173', 'http://localhost:3000'];
    const isLocalOrigin = origin
      ? /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)
      : false;
    const localDevOk = !config.isProduction && isLocalOrigin;
    if (!origin || allowed.includes(origin) || localDevOk) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

/* -------------------------------- Parsing ------------------------------- */
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.env !== 'test' && config.env !== 'production') {
  app.use(morgan('dev'));
}

/* ------------------------------ Rate limits ----------------------------- */
app.use('/api', apiLimiter);

/* -------------------------------- Routes ------------------------------- */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      env: config.env,
      uptime: Math.round(process.uptime()),
      marketSource: marketData.isLiveConfigured() ? 'live' : 'simulated',
      simulated: !marketData.isLiveConfigured(),
      disclaimer: 'StockSmart is a paper-trading education platform. No real money is involved.',
    },
  });
});

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.json({
    name: 'StockSmart API',
    version: '1.0.0',
    description: 'Virtual stock market simulator & financial learning platform (paper trading only)',
    docs: '/api/health',
  });
});

app.use(notFound);
app.use(errorHandler);

/* -------------------------------- Boot ---------------------------------- */
async function start() {
  try {
    await connectDB();
    const server = app.listen(config.port, () => {
      // eslint-disable-next-line no-console
      console.log(
        `[api] StockSmart listening on http://localhost:${config.port} (${config.env}) - market data: ${
          marketData.isLiveConfigured() ? 'live provider' : 'SIMULATED'
        }`
      );
    });

    const shutdown = (signal) => {
      // eslint-disable-next-line no-console
      console.log(`[api] ${signal} received, shutting down...`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[api] Failed to start:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = app;
