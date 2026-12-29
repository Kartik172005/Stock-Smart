const mongoose = require('mongoose');
const config = require('../config');

/**
 * Per-user virtual cash ledger. Every user starts with a fixed virtual balance.
 * There is no real money anywhere in this system.
 */
const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    startingBalance: {
      type: Number,
      default: () => config.initialVirtualBalance,
      min: 0,
    },
    balance: {
      type: Number,
      default: () => config.initialVirtualBalance,
      min: 0,
    },
    /** Sum of all realised (locked-in) profit and loss from completed sells. */
    realizedPnl: {
      type: Number,
      default: 0,
    },
    /** Total virtual cash spent on buys (never withdrawn - no real money exists). */
    totalInvested: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Wallet', walletSchema);
