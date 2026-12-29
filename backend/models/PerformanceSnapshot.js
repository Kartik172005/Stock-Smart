const mongoose = require('mongoose');

/**
 * End-of-day (and on-demand) portfolio valuation snapshot.
 * Powers weekly / monthly leaderboard periods and the portfolio value chart.
 * Since every account starts from the same virtual balance, percentage return
 * over a window is a fair, deposit-independent ranking metric.
 */
const performanceSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    /** YYYY-MM-DD in UTC - one snapshot per user per day. */
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    portfolioValue: { type: Number, required: true, min: 0 },
    cash: { type: Number, required: true, min: 0 },
    holdingsValue: { type: Number, required: true, min: 0 },
    investedValue: { type: Number, default: 0, min: 0 },
    realizedPnl: { type: Number, default: 0 },
    returnPct: { type: Number, default: 0 },
  },
  { timestamps: true }
);

performanceSnapshotSchema.index({ userId: 1, dateKey: 1 }, { unique: true });
performanceSnapshotSchema.index({ dateKey: -1 });

module.exports = mongoose.model('PerformanceSnapshot', performanceSnapshotSchema);
