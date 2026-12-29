const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { getRiskAnalysis } = require('../services/risk');

/**
 * GET /api/risk/analysis
 */
const analysis = asyncHandler(async (req, res) => {
  const data = await getRiskAnalysis(req.user._id);
  return ok(res, data);
});

module.exports = { analysis };
