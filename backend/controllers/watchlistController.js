const Watchlist = require('../models/Watchlist');
const Stock = require('../models/Stock');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const marketData = require('../services/marketData');
const { ensureAccounts } = require('../services/trading');

const MAX_SYMBOLS = 50;

async function loadWatchlist(userId) {
  await ensureAccounts(userId);
  let doc = await Watchlist.findOne({ userId });
  if (!doc) {
    doc = await Watchlist.create({ userId, symbols: [] });
  }
  return doc;
}

/** Attach live/simulated quotes to a list of symbols, skipping unknown ones. */
async function withQuotes(symbols) {
  const unique = [...new Set(symbols.map((s) => String(s).toUpperCase()))];
  if (unique.length === 0) return [];

  const stocks = await Stock.find({ symbol: { $in: unique } }).lean();
  const quotes = await marketData.getQuotes(stocks);
  const known = new Set(stocks.map((s) => s.symbol));
  return quotes.filter((q) => known.has(q.symbol));
}

/**
 * GET /api/watchlist
 */
const list = asyncHandler(async (req, res) => {
  const doc = await loadWatchlist(req.user._id);
  const quotes = await withQuotes(doc.symbols);

  return ok(res, {
    symbols: doc.symbols,
    stocks: quotes,
    total: quotes.length,
    source: quotes[0]?.source || 'simulated',
    sourceLabel: quotes[0]?.sourceLabel || 'Simulated data',
  });
});

/**
 * POST /api/watchlist  { symbol }
 */
const add = asyncHandler(async (req, res) => {
  const symbol = String(req.body.symbol || '').trim().toUpperCase();

  if (!/^[A-Z0-9&-]{1,20}$/.test(symbol)) {
    throw ApiError.badRequest('Invalid stock symbol.', { symbol: 'Invalid stock symbol.' });
  }

  const stock = await Stock.findOne({ symbol });
  if (!stock) throw ApiError.notFound(`Stock ${symbol} is not listed on StockSmart.`);

  const doc = await loadWatchlist(req.user._id);

  if (doc.symbols.includes(symbol)) {
    return ok(res, { symbols: doc.symbols, alreadyPresent: true }, `${symbol} is already on your watchlist.`);
  }
  if (doc.symbols.length >= MAX_SYMBOLS) {
    throw ApiError.badRequest(`Watchlist is limited to ${MAX_SYMBOLS} stocks.`);
  }

  doc.symbols.push(symbol);
  await doc.save();

  return ok(res, { symbols: doc.symbols, alreadyPresent: false }, `${symbol} added to your watchlist.`);
});

/**
 * DELETE /api/watchlist/:symbol
 */
const remove = asyncHandler(async (req, res) => {
  const symbol = String(req.params.symbol || '').trim().toUpperCase();
  const doc = await loadWatchlist(req.user._id);

  const before = doc.symbols.length;
  doc.symbols = doc.symbols.filter((s) => s !== symbol);
  if (doc.symbols.length !== before) await doc.save();

  return ok(res, { symbols: doc.symbols }, `${symbol} removed from your watchlist.`);
});

module.exports = { list, add, remove };
