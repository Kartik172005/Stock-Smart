const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { getLeaderboard } = require('../services/leaderboard');
const { recordSnapshot, getPortfolioSummary } = require('../services/portfolio');

/**
 * Shared builder so every leaderboard endpoint also refreshes the
 * requesting user's own snapshot (keeps rankings current).
 */
async function build(req, period, limit) {
  try {
    const summary = await getPortfolioSummary(req.user._id);
    await recordSnapshot(req.user._id, summary);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('[leaderboard] snapshot refresh failed:', error.message);
  }

  return getLeaderboard({
    period,
    limit,
    userId: req.user._id,
  });
}

/**
 * GET /api/leaderboard?period=all&limit=20
 */
const list = asyncHandler(async (req, res) => {
  const period = ['all', 'weekly', 'monthly'].includes(req.query.period)
    ? req.query.period
    : 'all';
  const data = await build(req, period, req.query.limit);
  return ok(res, data);
});

/**
 * GET /api/leaderboard/weekly
 */
const weekly = asyncHandler(async (req, res) => {
  const data = await build(req, 'weekly', req.query.limit);
  return ok(res, data);
});

/**
 * GET /api/leaderboard/monthly
 */
const monthly = asyncHandler(async (req, res) => {
  const data = await build(req, 'monthly', req.query.limit);
  return ok(res, data);
});

module.exports = { list, weekly, monthly };
