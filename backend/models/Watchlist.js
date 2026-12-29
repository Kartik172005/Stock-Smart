const mongoose = require('mongoose');

/** Per-user watchlist of stock symbols (one document per user). */
const watchlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    symbols: {
      type: [String],
      default: [],
      uppercase: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Watchlist', watchlistSchema);
