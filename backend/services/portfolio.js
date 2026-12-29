/**
 * Portfolio valuation, allocation and performance snapshots.
 * Every number is derived from live quotes + this user's own holdings only.
 */

const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Stock = require('../models/Stock');
const PerformanceSnapshot = require('../models/PerformanceSnapshot');
const marketData = require('./marketData');
const { ensureAccounts } = require('./trading');

const round2 = (n) => Math.round(n * 100) / 100;
/** Round an already-converted percentage (e.g. 12.345 -> 12.35). */
const roundPct = (n) => Math.round(n * 100) / 100;

function todayKey(now = new Date()) {
  return marketData.istDateKey(marketData.toIST(now));
}

function daysAgoKey(days, now = new Date()) {
  return marketData.istDateKey(marketData.toIST(new Date(now.getTime() - days * 86400000)));
}

/**
 * Build the complete private valuation for one user.
 */
async function getPortfolioSummary(userId, now = new Date()) {
  await ensureAccounts(userId);

  const uid = mongoose.Types.ObjectId.createFromHexString(String(userId));

  const [wallet, holdings] = await Promise.all([
    Wallet.findOne({ userId }),
    Holding.find({ userId, quantity: { $gt: 0 } }).sort({ symbol: 1 }),
  ]);

  const stocks = holdings.length
    ? await Stock.find({ symbol: { $in: holdings.map((h) => h.symbol) } })
    : [];
  const quotes = await marketData.getQuotes(stocks, now);
  const quoteMap = new Map(quotes.map((q) => [q.symbol, q]));

  let investedValue = 0;
  let holdingsValue = 0;
  let dayPnl = 0;

  const rows = holdings.map((h) => {
    const quote = quoteMap.get(h.symbol);
    const price = quote ? quote.price : h.averagePrice;
    const invested = round2(h.averagePrice * h.quantity);
    const value = round2(price * h.quantity);
    const unrealized = round2(value - invested);
    const lastClose = quote ? quote.lastClose : price;

    investedValue += invested;
    holdingsValue += value;
    dayPnl += (price - lastClose) * h.quantity;

    return {
      symbol: h.symbol,
      name: h.name || (quote ? quote.name : ''),
      sector: quote ? quote.sector : '',
      quantity: h.quantity,
      averagePrice: round2(h.averagePrice),
      currentPrice: round2(price),
      invested,
      currentValue: value,
      unrealizedPnl: unrealized,
      unrealizedPnlPct: invested > 0 ? roundPct((unrealized / invested) * 100) : 0,
      dayChangePct: quote ? quote.changePercent : 0,
      firstBoughtAt: h.firstBoughtAt,
      lastTradedAt: h.lastTradedAt,
      hasQuote: Boolean(quote),
    };
  });

  investedValue = round2(investedValue);
  holdingsValue = round2(holdingsValue);
  dayPnl = round2(dayPnl);

  const cash = round2(wallet ? wallet.balance : 0);
  const startingBalance = wallet ? wallet.startingBalance : 100000;
  const totalValue = round2(cash + holdingsValue);
  const unrealizedPnl = round2(holdingsValue - investedValue);
  const realizedPnl = round2(wallet ? wallet.realizedPnl : 0);
  const totalPnl = round2(totalValue - startingBalance);
  const totalPnlPct = startingBalance > 0 ? roundPct((totalPnl / startingBalance) * 100) : 0;
  const unrealizedPnlPct = investedValue > 0 ? roundPct((unrealizedPnl / investedValue) * 100) : 0;

  // Value history for the portfolio chart (last 30 daily snapshots).
  const history = await PerformanceSnapshot.find({ userId })
    .sort({ dateKey: -1 })
    .limit(30)
    .lean();
  history.reverse();

  return {
    cash,
    startingBalance,
    investedValue,
    holdingsValue,
    totalValue,
    unrealizedPnl,
    unrealizedPnlPct,
    realizedPnl,
    totalPnl,
    totalPnlPct,
    dayPnl,
    dayPnlPct:
      holdingsValue - dayPnl !== 0 ? roundPct((dayPnl / (holdingsValue - dayPnl)) * 100) : 0,
    holdingsCount: rows.length,
    holdings: rows,
    valueHistory: history.map((s) => ({
      date: s.dateKey,
      value: s.portfolioValue,
      cash: s.cash,
      holdingsValue: s.holdingsValue,
    })),
    asOf: now.toISOString(),
    source: 'simulated',
  };
}

/** Pie-chart friendly allocation across holdings + idle cash. */
async function getAllocation(userId, now = new Date()) {
  const summary = await getPortfolioSummary(userId, now);
  const total = summary.totalValue || 0;

  const stocks = summary.holdings.map((h) => ({
    label: h.symbol,
    name: h.name,
    value: h.currentValue,
    percentage: total > 0 ? roundPct((h.currentValue / total) * 100) : 0,
    kind: 'stock',
  }));

  const cash = {
    label: 'Cash',
    name: 'Available virtual cash',
    value: summary.cash,
    percentage: total > 0 ? roundPct((summary.cash / total) * 100) : 0,
    kind: 'cash',
  };

  const slices = [...stocks, cash].filter((s) => s.value > 0);

  return {
    totalValue: total,
    slices,
    stockCount: stocks.length,
    cashPercentage: cash.percentage,
  };
}

/**
 * Store today's valuation (at most once per hour per user).
 * Feeds the portfolio chart and the weekly/monthly leaderboard windows.
 */
async function recordSnapshot(userId, summary, now = new Date()) {
  try {
    const dateKey = todayKey(now);
    const payload = {
      portfolioValue: summary.totalValue,
      cash: summary.cash,
      holdingsValue: summary.holdingsValue,
      investedValue: summary.investedValue,
      realizedPnl: summary.realizedPnl,
      returnPct:
        summary.startingBalance > 0
          ? roundPct(((summary.totalValue - summary.startingBalance) / summary.startingBalance) * 100)
          : 0,
    };

    await PerformanceSnapshot.updateOne(
      { userId, dateKey },
      {
        $set: payload,
        $setOnInsert: { userId, dateKey },
      },
      { upsert: true }
    );
  } catch (error) {
    // Snapshots are best-effort telemetry and must never break a request.
    // eslint-disable-next-line no-console
    console.warn(`[snapshot] Failed for user ${userId}: ${error.message}`);
  }
}

/**
 * Baseline portfolio value for a leaderboard window.
 * Falls back to the fixed starting balance because every account begins with
 * the identical virtual amount and no deposits/withdrawals are possible.
 */
async function getWindowBaseline(userId, startDateKey, startingBalance) {
  const snapshot = await PerformanceSnapshot.findOne({
    userId,
    dateKey: { $lte: startDateKey },
  })
    .sort({ dateKey: -1 })
    .lean();

  return snapshot ? snapshot.portfolioValue : startingBalance;
}

module.exports = {
  getPortfolioSummary,
  getAllocation,
  recordSnapshot,
  getWindowBaseline,
  todayKey,
  daysAgoKey,
  round2,
  roundPct,
};
