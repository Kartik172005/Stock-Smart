const mongoose = require('mongoose');

/**
 * Tradable instrument definition. Live/intraday prices are produced by the
 * market-data service; the fields below are the static reference data plus the
 * last synchronised quote (used for offline reads and seed data).
 */
const stockSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sector: {
      type: String,
      default: 'Others',
      trim: true,
    },
    industry: {
      type: String,
      default: '',
      trim: true,
    },
    exchange: {
      type: String,
      enum: ['NSE', 'BSE'],
      default: 'NSE',
    },
    description: {
      type: String,
      default: '',
    },
    /** Simulation parameters (used only when no market-data API key is set). */
    basePrice: {
      type: Number,
      required: true,
      min: 0.01,
    },
    volatility: {
      type: Number,
      default: 0.018,
      min: 0,
      max: 0.2,
    },
    /** Reference fundamentals (illustrative figures for learning purposes). */
    marketCapCr: {
      type: Number,
      default: 0,
    },
    peRatio: {
      type: Number,
      default: 0,
    },
    eps: {
      type: Number,
      default: 0,
    },
    dividendYield: {
      type: Number,
      default: 0,
    },
    bookValue: {
      type: Number,
      default: 0,
    },
    week52High: {
      type: Number,
      default: 0,
    },
    week52Low: {
      type: Number,
      default: 0,
    },
    isTradable: {
      type: Boolean,
      default: true,
    },
    lastSyncedPrice: {
      type: Number,
      default: 0,
    },
    lastSyncedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

stockSchema.index({ name: 'text', symbol: 'text', sector: 'text' });

module.exports = mongoose.model('Stock', stockSchema);
