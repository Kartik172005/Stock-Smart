const rateLimit = require('express-rate-limit');

const isTest = process.env.NODE_ENV === 'test';

/** Broad ceiling for the whole API. */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 100000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many requests. Please slow down and try again shortly.' },
  },
});

/** Tighter ceiling for credential endpoints (brute-force protection). */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTest ? 100000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
  },
});

/** Trading endpoints are heavier and stateful. */
const tradeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isTest ? 100000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'You are placing orders too quickly. Please wait a moment.' },
  },
});

module.exports = { apiLimiter, authLimiter, tradeLimiter };
