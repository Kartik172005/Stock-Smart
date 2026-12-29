const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const {
  getPortfolioSummary,
  getAllocation,
  recordSnapshot,
} = require('../services/portfolio');

/**
 * GET /api/portfolio - complete private valuation (holdings + P/L).
 */
const summary = asyncHandler(async (req, res) => {
  const data = await getPortfolioSummary(req.user._id);
  // Best-effort snapshot for charts + leaderboard windows.
  await recordSnapshot(req.user._id, data);
  return ok(res, data);
});

/**
 * GET /api/portfolio/allocation - pie chart slices (stocks + cash).
 */
const allocation = asyncHandler(async (req, res) => {
  const data = await getAllocation(req.user._id);
  return ok(res, data);
});

/**
 * GET /api/portfolio/history - daily portfolio value snapshots.
 */
const history = asyncHandler(async (req, res) => {
  const data = await getPortfolioSummary(req.user._id);
  return ok(res, { valueHistory: data.valueHistory });
});

module.exports = { summary, allocation, history };
