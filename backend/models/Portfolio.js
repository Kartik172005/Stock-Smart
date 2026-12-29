const mongoose = require('mongoose');

/**
 * Aggregate container for one user's virtual portfolio.
 * Live values are always derived from current prices + holdings; the cached
 * figures below are refreshed after every trade for quick reads.
 */
const portfolioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    investedValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    holdingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalRealizedPnl: {
      type: Number,
      default: 0,
    },
    lastRecalculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Portfolio', portfolioSchema);
