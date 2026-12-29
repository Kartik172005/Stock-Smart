/**
 * Development helper: remove throwaway accounts created by the API test suite
 * so the demo leaderboard stays clean.
 *
 *   node utils/cleanup-test-users.js
 */
require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const Watchlist = require('../models/Watchlist');
const UserProgress = require('../models/UserProgress');
const PerformanceSnapshot = require('../models/PerformanceSnapshot');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const testUsers = await User.find({ email: /^(learner|other)-/ }).select('_id email');
  const ids = testUsers.map((u) => u._id);

  if (ids.length) {
    await Promise.all([
      User.deleteMany({ _id: { $in: ids } }),
      Wallet.deleteMany({ userId: { $in: ids } }),
      Portfolio.deleteMany({ userId: { $in: ids } }),
      Holding.deleteMany({ userId: { $in: ids } }),
      Transaction.deleteMany({ userId: { $in: ids } }),
      Watchlist.deleteMany({ userId: { $in: ids } }),
      UserProgress.deleteMany({ userId: { $in: ids } }),
      PerformanceSnapshot.deleteMany({ userId: { $in: ids } }),
    ]);
  }

  console.log(`[cleanup] removed ${ids.length} test account(s)`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('[cleanup] failed:', error.message);
  process.exit(1);
});
