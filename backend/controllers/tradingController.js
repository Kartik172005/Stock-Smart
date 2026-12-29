const Transaction = require('../models/Transaction');
const Holding = require('../models/Holding');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const { validateTrade } = require('../utils/validation');
const { buyStock, sellStock, ensureAccounts, getHolding } = require('../services/trading');

/**
 * Shared order validation - quantity rules run BEFORE the engine.
 * `maxQuantity` is supplied for SELL orders so users get an immediate,
 * friendly message when they try to sell shares they do not own.
 */
function parseOrder(req, maxQuantity) {
  const { errors, cleanSymbol, qty } = validateTrade({
    symbol: req.body.symbol,
    quantity: req.body.quantity,
    maxQuantity,
  });

  if (Object.keys(errors).length > 0) {
    // Surface the most relevant message at the top level while keeping
    // field-level errors for inline form feedback.
    const firstMessage = Object.values(errors)[0];
    throw ApiError.badRequest(firstMessage || 'Invalid order.', errors);
  }

  return {
    symbol: cleanSymbol,
    quantity: qty,
    idempotencyKey: req.body.idempotencyKey
      ? String(req.body.idempotencyKey).slice(0, 120)
      : undefined,
  };
}

/**
 * POST /api/trading/buy  { symbol, quantity, idempotencyKey? }
 */
const buy = asyncHandler(async (req, res) => {
  const order = parseOrder(req);
  const result = await buyStock(req.user._id, order);

  return ok(
    res,
    {
      transaction: result.transaction,
      wallet: result.wallet,
      holding: result.holding,
      duplicate: Boolean(result.duplicate),
    },
    result.duplicate
      ? 'This order was already processed - no changes were made.'
      : `Bought ${order.quantity} share(s) of ${order.symbol}.`
  );
});

/**
 * POST /api/trading/sell  { symbol, quantity, idempotencyKey? }
 */
const sell = asyncHandler(async (req, res) => {
  const symbol = String(req.body.symbol || '').trim().toUpperCase();
  const ownsSymbol = /^[A-Z0-9&-]{1,20}$/.test(symbol);
  const holding = ownsSymbol ? await getHolding(req.user._id, symbol) : null;
  const order = parseOrder(req, ownsSymbol ? (holding ? holding.quantity : 0) : undefined);

  // Ownership check happens again inside the engine with an atomic guard.
  const result = await sellStock(req.user._id, order);

  return ok(
    res,
    {
      transaction: result.transaction,
      wallet: result.wallet,
      holding: result.holding,
      duplicate: Boolean(result.duplicate),
    },
    result.duplicate
      ? 'This order was already processed - no changes were made.'
      : `Sold ${order.quantity} share(s) of ${order.symbol}.`
  );
});

/**
 * GET /api/trading/history?type=&symbol=&sort=&limit=
 */
const history = asyncHandler(async (req, res) => {
  await ensureAccounts(req.user._id);

  const filter = { userId: req.user._id };
  const type = String(req.query.type || '').toUpperCase();
  if (type === 'BUY' || type === 'SELL') filter.type = type;

  const symbol = String(req.query.symbol || '').trim().toUpperCase();
  if (symbol) filter.symbol = symbol;

  const sortField = String(req.query.sort || 'newest');
  const sorters = {
    newest: { executedAt: -1 },
    oldest: { executedAt: 1 },
    amountHigh: { totalAmount: -1 },
    amountLow: { totalAmount: 1 },
  };

  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

  const transactions = await Transaction.find(filter)
    .sort(sorters[sortField] || sorters.newest)
    .limit(limit)
    .lean();

  const totals = await Transaction.aggregate([
    { $match: { userId: req.user._id } },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        amount: { $sum: '$totalAmount' },
        realizedPnl: { $sum: '$realizedPnl' },
      },
    },
  ]);

  const stats = { BUY: { count: 0, amount: 0 }, SELL: { count: 0, amount: 0, realizedPnl: 0 } };
  totals.forEach((t) => {
    if (stats[t._id]) {
      stats[t._id].count = t.count;
      stats[t._id].amount = Math.round(t.amount * 100) / 100;
      if (t._id === 'SELL') stats[t._id].realizedPnl = Math.round(t.realizedPnl * 100) / 100;
    }
  });

  return ok(res, {
    transactions,
    stats,
    total: transactions.length,
  });
});

/**
 * GET /api/trading/positions - current open holdings (convenience endpoint).
 */
const positions = asyncHandler(async (req, res) => {
  const holdings = await Holding.find({ userId: req.user._id, quantity: { $gt: 0 } })
    .sort({ symbol: 1 })
    .lean();

  return ok(res, { positions: holdings, total: holdings.length });
});

module.exports = { buy, sell, history, positions };
