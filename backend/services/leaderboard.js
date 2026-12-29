/**
 * Leaderboard ranked by PERCENTAGE return - never by absolute profit - so the
 * ranking stays fair. Every account starts with the same virtual balance and
 * there are no deposits or withdrawals, so % return is the only fair metric.
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Holding = require('../models/Holding');
const Stock = require('../models/Stock');
const PerformanceSnapshot = require('../models/PerformanceSnapshot');
const marketData = require('./marketData');
const { getWindowBaseline, daysAgoKey } = require('./portfolio');

const round2 = (n) => Math.round(n * 100) / 100;
/** Round an already-converted percentage (e.g. 12.345 -> 12.35). */
const roundPct = (n) => Math.round(n * 100) / 100;

const PERIODS = {
  all: { label: 'All time', days: null },
  weekly: { label: 'This week', days: 7 },
  monthly: { label: 'This month', days: 30 },
};

/**
 * @param {{period?: 'all'|'weekly'|'monthly', limit?: number, userId?: string, now?: Date}} params
 */
async function getLeaderboard({ period = 'all', limit = 20, userId, now = new Date() }) {
  const key = PERIODS[period] ? period : 'all';
  const meta = PERIODS[key];
  const take = Math.min(Math.max(Number(limit) || 20, 1), 100);

  const users = await User.find({ isActive: true })
    .select('name email avatar role createdAt')
    .lean();

  if (users.length === 0) {
    return {
      period: key,
      periodLabel: meta.label,
      generatedAt: now.toISOString(),
      totalParticipants: 0,
      entries: [],
      you: null,
      source: 'simulated',
    };
  }

  const ids = users.map((u) => u._id);
  const [wallets, allStocks, holdings, baselines] = await Promise.all([
    Wallet.find({ userId: { $in: ids } }).lean(),
    Stock.find({ isTradable: true }).lean(),
    Holding.find({ userId: { $in: ids }, quantity: { $gt: 0 } }).lean(),
    meta.days
      ? PerformanceSnapshot.aggregate([
          {
            $match: {
              userId: { $in: ids },
              dateKey: { $lte: daysAgoKey(meta.days, now) },
            },
          },
          { $sort: { dateKey: -1 } },
          {
            $group: {
              _id: '$userId',
              baseline: { $first: '$portfolioValue' },
              asOf: { $first: '$dateKey' },
            },
          },
        ])
      : Promise.resolve([]),
  ]);

  const quotes = await marketData.getQuotes(allStocks, now);
  const priceMap = new Map(quotes.map((q) => [q.symbol, q.price]));
  const walletMap = new Map(wallets.map((w) => [String(w.userId), w]));
  const baselineMap = new Map(baselines.map((b) => [String(b._id), b]));

  const holdingsByUser = new Map();
  holdings.forEach((h) => {
    const uid = String(h.userId);
    const value = (priceMap.get(h.symbol) || h.averagePrice) * h.quantity;
    holdingsByUser.set(uid, (holdingsByUser.get(uid) || 0) + value);
  });

  const entries = users
    .map((user) => {
      const uid = String(user._id);
      const wallet = walletMap.get(uid);
      const startingBalance = wallet ? wallet.startingBalance : 100000;
      const cash = wallet ? wallet.balance : startingBalance;
      const holdingsValue = round2(holdingsByUser.get(uid) || 0);
      const portfolioValue = round2(cash + holdingsValue);

      let baseline = startingBalance;
      if (meta.days) {
        const found = baselineMap.get(uid);
        baseline = found ? found.baseline : startingBalance;
      }

      const returnPct =
        baseline > 0 ? roundPct(((portfolioValue - baseline) / baseline) * 100) : 0;
      const totalReturn = round2(portfolioValue - startingBalance);

      return {
        userId: uid,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        portfolioValue,
        cash: round2(cash),
        holdingsValue,
        totalReturn,
        returnPct,
        baselineValue: round2(baseline),
        holdingsCount: holdingsByUser.has(uid)
          ? holdings.filter((h) => String(h.userId) === uid).length
          : 0,
        joinedAt: user.createdAt,
      };
    })
    // Only users who actually hold positions (or hold cash differently from
    // the start) are meaningfully ranked; everybody else is still listed but
    // sorted naturally by their return.
    .sort((a, b) => b.returnPct - a.returnPct || b.portfolioValue - a.portfolioValue);

  entries.forEach((entry, index) => {
    entry.rank = index + 1;
    entry.isYou = userId ? String(entry.userId) === String(userId) : false;
  });

  const top = entries.slice(0, take);
  const you = userId ? entries.find((e) => e.isYou) || null : null;

  return {
    period: key,
    periodLabel: meta.label,
    generatedAt: now.toISOString(),
    totalParticipants: entries.length,
    rankedBy: 'portfolio return percentage',
    entries: top,
    you,
    source: 'simulated',
  };
}

module.exports = { getLeaderboard, PERIODS };
