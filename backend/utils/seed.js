/**
 * StockSmart development seeder.
 *
 *   npm run seed          # idempotent - upserts stocks, lessons, quizzes + demo users
 *   npm run seed -- --fresh   # drops the database first (DESTRUCTIVE)
 *
 * Demo logins (development only):  aarav@stocksmart.dev / password123
 */

require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const { connectDB, disconnectDB } = require('../config/db');
const config = require('../config');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const Watchlist = require('../models/Watchlist');
const Stock = require('../models/Stock');
const LearningLesson = require('../models/LearningLesson');
const Quiz = require('../models/Quiz');
const UserProgress = require('../models/UserProgress');
const PerformanceSnapshot = require('../models/PerformanceSnapshot');

const marketData = require('../services/marketData');
const { stocks, lessons, quizzes, demoUsers } = require('./seedData');

const round2 = (n) => Math.round(n * 100) / 100;
const daysAgoIso = (days, hour = 11) => {
  const d = new Date(Date.now() - days * 86400000);
  d.setUTCHours(hour, 30, 0, 0);
  return d;
};
const dateKeyAgo = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

async function seedStocks() {
  for (const s of stocks) {
    await Stock.findOneAndUpdate(
      { symbol: s.symbol },
      { $set: s },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  console.log(`[seed] ${stocks.length} stocks upserted`);
}

async function seedLearning() {
  for (const lesson of lessons) {
    await LearningLesson.findOneAndUpdate(
      { slug: lesson.slug },
      { $set: lesson },
      { upsert: true, new: true }
    );
  }

  for (const quiz of quizzes) {
    await Quiz.findOneAndUpdate(
      { slug: quiz.slug },
      { $set: quiz },
      { upsert: true, new: true }
    );
  }

  console.log(`[seed] ${lessons.length} lessons + ${quizzes.length} quizzes upserted`);
}

async function seedDemoUsers() {
  const stockDocs = await Stock.find({}).lean();
  const stockMap = new Map(stockDocs.map((s) => [s.symbol, s]));
  const quotes = await marketData.getQuotes(stockDocs);
  const quoteMap = new Map(quotes.map((q) => [q.symbol, q]));

  for (const demo of demoUsers) {
    const passwordHash = await bcrypt.hash(demo.password, 10);

    let user = await User.findOne({ email: demo.email });
    if (!user) {
      user = await User.create({
        name: demo.name,
        email: demo.email,
        password: passwordHash,
        lastLoginAt: new Date(),
      });
    } else if (!user.password) {
      user.password = passwordHash;
      await user.save();
    }

    const [wallet, portfolio] = await Promise.all([
      Wallet.findOneAndUpdate(
        { userId: user._id },
        { $setOnInsert: { userId: user._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ),
      Portfolio.findOneAndUpdate(
        { userId: user._id },
        { $setOnInsert: { userId: user._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ),
    ]);

    await UserProgress.findOneAndUpdate(
      { userId: user._id },
      { $setOnInsert: { userId: user._id } },
      { upsert: true, new: true }
    );

    // ---- Positions -------------------------------------------------
    await Holding.deleteMany({ userId: user._id });
    let invested = 0;

    for (const h of demo.profile.holdings) {
      const stock = stockMap.get(h.symbol);
      if (!stock) continue;
      invested += h.averagePrice * h.quantity;
      await Holding.create({
        userId: user._id,
        portfolioId: portfolio._id,
        symbol: h.symbol,
        name: stock.name,
        quantity: h.quantity,
        averagePrice: h.averagePrice,
        firstBoughtAt: daysAgoIso(21),
        lastTradedAt: daysAgoIso(9),
      });
    }

    wallet.balance = demo.profile.cash;
    wallet.startingBalance = config.initialVirtualBalance;
    wallet.totalInvested = round2(invested);
    wallet.realizedPnl = demo.email.startsWith('diya') ? 1240.5 : 0;
    await wallet.save();

    // ---- Watchlist -------------------------------------------------
    await Watchlist.findOneAndUpdate(
      { userId: user._id },
      {
        $set: { symbols: demo.profile.watchlist },
        $setOnInsert: { userId: user._id },
      },
      { upsert: true, new: true }
    );

    // ---- Transaction history --------------------------------------
    await Transaction.deleteMany({ userId: user._id });

    const orders = demo.profile.holdings.slice(0, 4);
    for (let i = 0; i < orders.length; i += 1) {
      const h = orders[i];
      await Transaction.create({
        userId: user._id,
        portfolioId: portfolio._id,
        symbol: h.symbol,
        name: stockMap.get(h.symbol)?.name || h.symbol,
        type: 'BUY',
        quantity: h.quantity,
        price: h.averagePrice,
        totalAmount: round2(h.averagePrice * h.quantity),
        realizedPnl: 0,
        idempotencyKey: `seed:${demo.email}:buy:${h.symbol}`,
        executedAt: daysAgoIso(21 - i * 3, 10 + i),
      });
    }

    if (demo.email.startsWith('diya')) {
      await Transaction.create({
        userId: user._id,
        portfolioId: portfolio._id,
        symbol: 'ITC',
        name: 'ITC Limited',
        type: 'SELL',
        quantity: 5,
        price: 468.35,
        totalAmount: round2(468.35 * 5),
        realizedPnl: 135.75,
        idempotencyKey: `seed:${demo.email}:sell:ITC`,
        executedAt: daysAgoIso(4, 13),
      });
    }

    // ---- Performance snapshots (leaderboard windows + value chart) --
    await PerformanceSnapshot.deleteMany({ userId: user._id });
    const currentValue =
      demo.profile.cash + demo.profile.holdings.reduce((sum, h) => {
        const quote = quoteMap.get(h.symbol);
        return sum + (quote ? quote.price : h.averagePrice) * h.quantity;
      }, 0);

    for (let d = 13; d >= 0; d -= 1) {
      const wave = Math.sin(d * 0.9 + demo.name.length) * 0.012;
      const value = round2(currentValue * (1 - d * 0.0015 + wave));
      await PerformanceSnapshot.findOneAndUpdate(
        { userId: user._id, dateKey: dateKeyAgo(d) },
        {
          $set: {
            portfolioValue: value,
            cash: demo.profile.cash,
            holdingsValue: round2(value - demo.profile.cash),
            investedValue: round2(invested),
            realizedPnl: wallet.realizedPnl,
            returnPct: round2(((value - config.initialVirtualBalance) / config.initialVirtualBalance) * 100),
          },
          $setOnInsert: { userId: user._id, dateKey: dateKeyAgo(d) },
        },
        { upsert: true, new: true }
      );
    }
  }

  console.log(`[seed] ${demoUsers.length} demo users created (password: password123)`);
}

async function main() {
  const fresh = process.argv.includes('--fresh');

  await connectDB();

  if (fresh) {
    console.log('[seed] --fresh: dropping database...');
    await mongoose.connection.dropDatabase();
  }

  await seedStocks();
  await seedLearning();
  await seedDemoUsers();

  const [users, txns, holdings] = await Promise.all([
    User.countDocuments({}),
    Transaction.countDocuments({}),
    Holding.countDocuments({}),
  ]);

  console.log('[seed] Done.');
  console.log(`[seed] users=${users} transactions=${txns} holdings=${holdings}`);
  console.log('[seed] Sign in with aarav@stocksmart.dev / password123');

  await disconnectDB();
  process.exit(0);
}

main().catch(async (error) => {
  console.error('[seed] Failed:', error);
  try {
    await disconnectDB();
  } catch (_) {
    /* ignore */
  }
  process.exit(1);
});
