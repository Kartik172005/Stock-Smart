/**
 * Virtual trading engine (paper trading only - no real money, no brokerage).
 *
 * Guarantees enforced here (server side, never trusted to the client):
 *   - a buy can never exceed the available virtual balance
 *   - a sell can never exceed the shares actually owned
 *   - average purchase price is maintained correctly on every buy
 *   - realised profit/loss is computed and stored on every sell
 *   - an idempotency key makes duplicate order processing impossible
 *   - every mutation runs under a per-user lock + conditional DB updates so
 *     concurrent requests cannot double-spend the same balance or shares
 */

const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Transaction = require('../models/Transaction');
const Stock = require('../models/Stock');
const Watchlist = require('../models/Watchlist');
const UserProgress = require('../models/UserProgress');
const ApiError = require('../utils/ApiError');
const marketData = require('./marketData');

const round2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ */
/* Per-user mutex (protects a single process from self-races)          */
/* ------------------------------------------------------------------ */

const userLocks = new Map();

function withUserLock(userId, fn) {
  const key = String(userId);
  const previous = userLocks.get(key) || Promise.resolve();
  const next = previous.then(fn, fn);
  const tail = next.then(
    () => undefined,
    () => undefined
  );
  userLocks.set(key, tail);
  tail.then(() => {
    if (userLocks.get(key) === tail) userLocks.delete(key);
  });
  return next;
}

/* ------------------------------------------------------------------ */
/* Account bootstrap                                                   */
/* ------------------------------------------------------------------ */

/**
 * Idempotently creates the wallet / portfolio / watchlist / progress records
 * that back every private simulation account.
 */
async function ensureAccounts(userId) {
  const [wallet, portfolio] = await Promise.all([
    Wallet.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ),
    Portfolio.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ),
  ]);

  await Promise.all([
    Watchlist.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, new: true }
    ),
    UserProgress.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, new: true }
    ),
  ]);

  return { wallet, portfolio };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function requireStock(symbol) {
  const stock = await Stock.findOne({ symbol: String(symbol).toUpperCase() });
  if (!stock) throw ApiError.notFound(`Stock ${symbol} is not listed on StockSmart.`);
  if (stock.isTradable === false) {
    throw ApiError.badRequest(`${stock.symbol} is currently not tradable.`);
  }
  return stock;
}

async function getHolding(userId, symbol) {
  return Holding.findOne({ userId, symbol: String(symbol).toUpperCase() });
}

function buildOrderResult(transaction, wallet, holding) {
  return {
    transaction,
    wallet: {
      balance: wallet.balance,
      realizedPnl: wallet.realizedPnl,
      totalInvested: wallet.totalInvested,
    },
    holding: holding
      ? {
          symbol: holding.symbol,
          quantity: holding.quantity,
          averagePrice: holding.averagePrice,
        }
      : { symbol: transaction.symbol, quantity: 0, averagePrice: 0 },
  };
}

/** Recompute and cache the portfolio aggregates after any trade. */
async function refreshPortfolioCache(userId) {
  const [portfolio, agg] = await Promise.all([
    Portfolio.findOne({ userId }),
    Holding.aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(String(userId)) } },
      {
        $group: {
          _id: null,
          invested: { $sum: { $multiply: ['$averagePrice', '$quantity'] } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  if (portfolio) {
    portfolio.investedValue = round2(agg[0]?.invested || 0);
    portfolio.holdingsCount = agg[0]?.count || 0;
    portfolio.lastRecalculatedAt = new Date();
    await portfolio.save();
  }
}

/* ------------------------------------------------------------------ */
/* BUY                                                                 */
/* ------------------------------------------------------------------ */

/**
 * Execute a virtual buy order.
 * @param {string} userId
 * @param {{symbol: string, quantity: number, idempotencyKey?: string}} params
 */
async function buyStock(userId, { symbol, quantity, idempotencyKey }) {
  const stock = await requireStock(symbol);
  const quote = await marketData.getQuote(stock);
  const price = quote.price;
  const cost = round2(price * quantity);
  const now = new Date();
  const key =
    idempotencyKey || `buy:${userId}:${symbol}:${now.getTime()}:${Math.random().toString(36).slice(2, 8)}`;

  return withUserLock(userId, async () => {
    // 1. Duplicate protection - a retried order returns the original result.
    const existing = await Transaction.findOne({ userId, idempotencyKey: key });
    if (existing) {
      const [wallet, holding] = await Promise.all([
        Wallet.findOne({ userId }),
        getHolding(userId, existing.symbol),
      ]);
      return { ...buildOrderResult(existing, wallet, holding), duplicate: true };
    }

    // 2. Deduct cash with a balance guard - atomic and self-validating.
    const wallet = await Wallet.findOneAndUpdate(
      { userId, balance: { $gte: cost } },
      { $inc: { balance: -cost, totalInvested: cost } },
      { new: true }
    );
    if (!wallet) {
      throw ApiError.badRequest(
        `Insufficient virtual balance. This order needs ₹${cost.toLocaleString('en-IN')} but only ₹${(
          (await Wallet.findOne({ userId }))?.balance || 0
        ).toLocaleString('en-IN')} is available.`
      );
    }

    let holding;
    let transaction;
    try {
      // 3. Update (or create) the position with a weighted average price.
      const existingHolding = await getHolding(userId, stock.symbol);

      if (existingHolding) {
        const previousValue = existingHolding.averagePrice * existingHolding.quantity;
        const newQuantity = existingHolding.quantity + quantity;
        holding = await Holding.findOneAndUpdate(
          { _id: existingHolding._id },
          {
            $set: {
              quantity: newQuantity,
              averagePrice: round2((previousValue + cost) / newQuantity),
              lastTradedAt: now,
              name: stock.name,
            },
          },
          { new: true }
        );
      } else {
        holding = await Holding.create({
          userId,
          portfolioId: (await Portfolio.findOne({ userId }))._id,
          symbol: stock.symbol,
          name: stock.name,
          quantity,
          averagePrice: price,
          firstBoughtAt: now,
          lastTradedAt: now,
        });
      }

      // 4. Record the immutable order history entry.
      transaction = await Transaction.create({
        userId,
        portfolioId: holding.portfolioId,
        symbol: stock.symbol,
        name: stock.name,
        type: 'BUY',
        quantity,
        price,
        totalAmount: cost,
        realizedPnl: 0,
        idempotencyKey: key,
        executedAt: now,
      });
    } catch (error) {
      // Compensate: refund the cash that was already deducted.
      await Wallet.updateOne({ userId }, { $inc: { balance: cost, totalInvested: -cost } });
      throw error;
    }

    await refreshPortfolioCache(userId);
    const freshWallet = await Wallet.findOne({ userId });
    return buildOrderResult(transaction, freshWallet, holding);
  });
}

/* ------------------------------------------------------------------ */
/* SELL                                                                */
/* ------------------------------------------------------------------ */

/**
 * Execute a virtual sell order and lock in profit/loss.
 * @param {string} userId
 * @param {{symbol: string, quantity: number, idempotencyKey?: string}} params
 */
async function sellStock(userId, { symbol, quantity, idempotencyKey }) {
  const stock = await requireStock(symbol);
  const quote = await marketData.getQuote(stock);
  const price = quote.price;
  const proceeds = round2(price * quantity);
  const now = new Date();
  const key =
    idempotencyKey || `sell:${userId}:${symbol}:${now.getTime()}:${Math.random().toString(36).slice(2, 8)}`;

  return withUserLock(userId, async () => {
    // 1. Duplicate protection.
    const existing = await Transaction.findOne({ userId, idempotencyKey: key });
    if (existing) {
      const [wallet, holding] = await Promise.all([
        Wallet.findOne({ userId }),
        getHolding(userId, existing.symbol),
      ]);
      return { ...buildOrderResult(existing, wallet, holding), duplicate: true };
    }

    // 2. Verify ownership before touching anything.
    const owned = await getHolding(userId, stock.symbol);
    if (!owned || owned.quantity < quantity) {
      throw ApiError.badRequest(
        `You cannot sell ${quantity} share(s) of ${stock.symbol}. You only own ${
          owned ? owned.quantity : 0
        }.`
      );
    }

    const realizedPnl = round2((price - owned.averagePrice) * quantity);
    const portfolioId = owned.portfolioId;
    const averagePrice = owned.averagePrice;

    // 3. Conditionally decrement shares ($gte guard = cannot oversell).
    const decremented = await Holding.findOneAndUpdate(
      { userId, symbol: stock.symbol, quantity: { $gte: quantity } },
      {
        $inc: { quantity: -quantity },
        $set: { lastTradedAt: now, realizedPnl: round2(owned.realizedPnl + realizedPnl) },
      },
      { new: true }
    );
    if (!decremented) {
      throw ApiError.badRequest(
        `Shares of ${stock.symbol} were sold by a concurrent order. Please refresh and try again.`
      );
    }

    let removedQuantity = 0;
    let transaction;
    try {
      // 4. Credit the cash and lock in the P/L.
      await Wallet.updateOne(
        { userId },
        { $inc: { balance: proceeds, realizedPnl, totalInvested: -round2(averagePrice * quantity) } }
      );

      // A fully closed position is removed from the holdings list.
      if (decremented.quantity === 0) {
        removedQuantity = quantity;
        await Holding.deleteOne({ _id: decremented._id });
      }

      // 5. Record history.
      transaction = await Transaction.create({
        userId,
        portfolioId,
        symbol: stock.symbol,
        name: stock.name,
        type: 'SELL',
        quantity,
        price,
        totalAmount: proceeds,
        realizedPnl,
        idempotencyKey: key,
        executedAt: now,
      });
    } catch (error) {
      // Compensate: restore shares and reverse the cash credit.
      await Holding.updateOne(
        { userId, symbol: stock.symbol },
        {
          $inc: { quantity: quantity - removedQuantity },
          $set: { lastTradedAt: now },
          $setOnInsert: {
            userId,
            portfolioId,
            symbol: stock.symbol,
            name: stock.name,
            averagePrice,
            firstBoughtAt: now,
          },
        },
        { upsert: true }
      );
      await Wallet.updateOne(
        { userId },
        { $inc: { balance: -proceeds, realizedPnl: -realizedPnl, totalInvested: round2(averagePrice * quantity) } }
      );
      throw error;
    }

    await refreshPortfolioCache(userId);
    const freshWallet = await Wallet.findOne({ userId });
    const freshHolding = await getHolding(userId, stock.symbol);
    return buildOrderResult(transaction, freshWallet, freshHolding);
  });
}

module.exports = {
  buyStock,
  sellStock,
  ensureAccounts,
  getHolding,
  refreshPortfolioCache,
  withUserLock,
  requireStock,
  round2,
};
