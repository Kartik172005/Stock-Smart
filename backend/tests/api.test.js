/**
 * StockSmart end-to-end API tests (node:test + supertest-style fetch).
 *
 * Run:  npm test          (from backend/)
 *
 * The suite boots the Express app on an ephemeral port against the configured
 * MongoDB database and exercises the full registration -> trading -> analytics
 * -> learning -> leaderboard flow, including the failure paths that guard the
 * virtual wallet.
 */

process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const app = require('../server');
const { connectDB, disconnectDB } = require('../config/db');

let server;
let base;
let token;
let otherToken;
let quizSlug;
const unique = Date.now().toString(36);
const testEmail = `learner-${unique}@stocksmart.dev`;
const otherEmail = `other-${unique}@stocksmart.dev`;
const TEST_PASSWORD = 'secret123';

async function call(method, path, { body, auth = token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    /* non-JSON response */
  }
  return { status: res.status, json };
}

before(async () => {
  await connectDB();
  server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));

  // Remove the throwaway accounts created by this run.
  try {
    const User = require('../models/User');
    const Wallet = require('../models/Wallet');
    const Portfolio = require('../models/Portfolio');
    const Holding = require('../models/Holding');
    const Transaction = require('../models/Transaction');
    const Watchlist = require('../models/Watchlist');
    const UserProgress = require('../models/UserProgress');
    const PerformanceSnapshot = require('../models/PerformanceSnapshot');

    const testUsers = await User.find({
      email: { $regex: `^(learner|other)-${unique}` },
    }).select('_id');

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
  } catch (error) {
    console.warn('[test] cleanup skipped:', error.message);
  }

  await disconnectDB();
});

/* ------------------------------------------------------------------ */

test('health endpoint reports simulated market data', async () => {
  const { status, json } = await call('GET', '/api/health', { auth: null });
  assert.equal(status, 200);
  assert.equal(json.data.status, 'ok');
  assert.ok(['live', 'simulated'].includes(json.data.marketSource));
});

test('register creates an account with a virtual wallet', async () => {
  const { status, json } = await call(
    'POST',
    '/api/auth/register',
    { body: { name: 'Test Learner', email: testEmail, password: TEST_PASSWORD }, auth: null }
  );
  assert.equal(status, 200, JSON.stringify(json));
  assert.ok(json.data.token);
  assert.equal(json.data.user.email, testEmail);
  assert.equal(json.data.wallet.startingBalance, 100000);
  token = json.data.token;
});

test('register rejects duplicate emails and weak passwords', async () => {
  const dup = await call('POST', '/api/auth/register', {
    body: { name: 'Test Learner', email: testEmail, password: TEST_PASSWORD },
    auth: null,
  });
  assert.equal(dup.status, 400);
  assert.ok(dup.json.error.details.email);

  const weak = await call('POST', '/api/auth/register', {
    body: { name: 'X', email: `weak-${unique}@stocksmart.dev`, password: '123' },
    auth: null,
  });
  assert.equal(weak.status, 400);
});

test('login works with correct credentials and fails with wrong ones', async () => {
  const okLogin = await call('POST', '/api/auth/login', {
    body: { email: testEmail, password: TEST_PASSWORD },
    auth: null,
  });
  assert.equal(okLogin.status, 200);

  const badLogin = await call('POST', '/api/auth/login', {
    body: { email: testEmail, password: 'wrong-password' },
    auth: null,
  });
  assert.equal(badLogin.status, 401);
});

test('protected routes reject missing/invalid tokens', async () => {
  const noAuth = await call('GET', '/api/portfolio', { auth: null });
  assert.equal(noAuth.status, 401);

  const badAuth = await call('GET', '/api/portfolio', { auth: 'not-a-real-token' });
  assert.equal(badAuth.status, 401);
});

test('stock market lists the seeded NSE universe as simulated data', async () => {
  const { status, json } = await call('GET', '/api/stocks', { auth: null });
  assert.equal(status, 200);
  assert.ok(json.data.stocks.length >= 10);
  assert.equal(json.data.stocks[0].source, 'simulated');
  assert.ok(json.data.stocks[0].sourceLabel.includes('Simulated'));
  assert.ok(json.data.stocks.every((s) => typeof s.price === 'number' && s.price > 0));
});

test('stock detail and history endpoints return quotes and chart points', async () => {
  const detail = await call('GET', '/api/stocks/RELIANCE', { auth: null });
  assert.equal(detail.status, 200);
  assert.equal(detail.json.data.stock.symbol, 'RELIANCE');
  assert.ok(detail.json.data.quote.price > 0);

  const missing = await call('GET', '/api/stocks/NOTREAL', { auth: null });
  assert.equal(missing.status, 404);

  const history = await call('GET', '/api/stocks/RELIANCE/history?range=1M', { auth: null });
  assert.equal(history.status, 200);
  assert.ok(history.json.data.points.length >= 15);
  assert.ok(history.json.data.points.every((p) => typeof p.p === 'number'));
});

test('market overview returns indices, breadth and movers', async () => {
  const { status, json } = await call('GET', '/api/stocks/overview', { auth: null });
  assert.equal(status, 200);
  assert.equal(json.data.indices.length, 2);
  assert.ok(json.data.breadth.total >= 10);
  assert.ok(Array.isArray(json.data.topGainers));
  assert.ok(Array.isArray(json.data.topLosers));
});

test('buying stocks deducts virtual cash and creates a holding', async () => {
  const before = await call('GET', '/api/portfolio/summary');
  const cashBefore = before.json.data.cash;

  const { status, json } = await call('POST', '/api/trading/buy', {
    body: { symbol: 'RELIANCE', quantity: 2 },
  });
  assert.equal(status, 200, JSON.stringify(json));
  assert.equal(json.data.transaction.type, 'BUY');
  assert.equal(json.data.transaction.quantity, 2);

  const after = await call('GET', '/api/portfolio/summary');
  const cashAfter = after.json.data.cash;
  const cost = json.data.transaction.totalAmount;

  assert.equal(Math.round((cashBefore - cashAfter) * 100) / 100, cost);
  assert.ok(after.json.data.holdings.some((h) => h.symbol === 'RELIANCE' && h.quantity === 2));
});

test('backend rejects buys that exceed the available balance', async () => {
  const { status, json } = await call('POST', '/api/trading/buy', {
    body: { symbol: 'TCS', quantity: 999999 },
  });
  assert.equal(status, 400);
  assert.match(json.error.message, /Insufficient virtual balance/);
});

test('backend rejects selling more shares than owned', async () => {
  const { status, json } = await call('POST', '/api/trading/sell', {
    body: { symbol: 'RELIANCE', quantity: 500 },
  });
  assert.equal(status, 400);
  assert.match(json.error.message, /cannot sell/i);
});

test('selling records realised profit/loss and restores cash', async () => {
  const before = await call('GET', '/api/portfolio/summary');

  const { status, json } = await call('POST', '/api/trading/buy', {
    body: { symbol: 'ITC', quantity: 10 },
  });
  assert.equal(status, 200, JSON.stringify(json));

  const sell = await call('POST', '/api/trading/sell', {
    body: { symbol: 'ITC', quantity: 4 },
  });
  assert.equal(sell.status, 200, JSON.stringify(sell.json));
  assert.equal(sell.json.data.transaction.type, 'SELL');
  assert.equal(sell.json.data.transaction.quantity, 4);
  assert.ok(typeof sell.json.data.transaction.realizedPnl === 'number');

  const after = await call('GET', '/api/portfolio/summary');
  assert.ok(after.json.data.cash > before.json.data.cash - 10000);
  assert.ok(after.json.data.holdings.some((h) => h.symbol === 'ITC' && h.quantity === 6));
  assert.ok(after.json.data.realizedPnl !== 0 || sell.json.data.transaction.realizedPnl === 0);
});

test('an idempotency key prevents duplicate order processing', async () => {
  const key = `test-idem-${unique}`;
  const first = await call('POST', '/api/trading/buy', {
    body: { symbol: 'WIPRO', quantity: 3, idempotencyKey: key },
  });
  assert.equal(first.status, 200, JSON.stringify(first.json));
  assert.equal(first.json.data.duplicate, false);

  const mid = await call('GET', '/api/portfolio/summary');

  const second = await call('POST', '/api/trading/buy', {
    body: { symbol: 'WIPRO', quantity: 3, idempotencyKey: key },
  });
  assert.equal(second.status, 200);
  assert.equal(second.json.data.duplicate, true);

  const after = await call('GET', '/api/portfolio/summary');
  assert.equal(after.json.data.cash, mid.json.data.cash, 'cash must not be deducted twice');
  assert.equal(after.json.data.holdings.find((h) => h.symbol === 'WIPRO').quantity, 3);
});

test('average purchase price is weighted across multiple buys', async () => {
  await call('POST', '/api/trading/buy', { body: { symbol: 'SBIN', quantity: 5 } });
  await call('POST', '/api/trading/buy', { body: { symbol: 'SBIN', quantity: 5 } });

  const { json } = await call('GET', '/api/portfolio');
  const sbin = json.data.holdings.find((h) => h.symbol === 'SBIN');
  assert.ok(sbin, 'SBIN holding should exist');
  assert.equal(sbin.quantity, 10);
  assert.ok(sbin.averagePrice > 0);
  assert.equal(
    Math.round(sbin.invested * 100) / 100,
    Math.round(sbin.averagePrice * sbin.quantity * 100) / 100
  );
});

test('portfolio summary maths are internally consistent', async () => {
  const { status, json } = await call('GET', '/api/portfolio/summary');
  assert.equal(status, 200);
  const d = json.data;

  assert.equal(
    Math.round((d.cash + d.holdingsValue) * 100) / 100,
    Math.round(d.totalValue * 100) / 100
  );
  assert.equal(d.holdings.length, d.holdingsCount);
  assert.ok(d.holdings.every((h) => h.quantity > 0 && h.averagePrice > 0));
  assert.ok(typeof d.unrealizedPnl === 'number');
  assert.ok(typeof d.realizedPnl === 'number');
});

test('portfolio allocation slices add up to the total value', async () => {
  const { status, json } = await call('GET', '/api/portfolio/allocation');
  assert.equal(status, 200);
  const sum = json.data.slices.reduce((acc, s) => acc + s.value, 0);
  assert.ok(Math.abs(sum - json.data.totalValue) < 1, `slice sum ${sum} vs ${json.data.totalValue}`);
  assert.ok(json.data.slices.some((s) => s.kind === 'cash'));
});

test('watchlist supports add, list and remove', async () => {
  const add = await call('POST', '/api/watchlist', { body: { symbol: 'INFY' } });
  assert.equal(add.status, 200);

  const list = await call('GET', '/api/watchlist');
  assert.equal(list.status, 200);
  assert.ok(list.json.data.symbols.includes('INFY'));
  assert.ok(list.json.data.stocks.every((s) => s.price > 0));

  const bad = await call('POST', '/api/watchlist', { body: { symbol: 'NOPE' } });
  assert.equal(bad.status, 404);

  const remove = await call('DELETE', '/api/watchlist/INFY');
  assert.equal(remove.status, 200);
  assert.ok(!remove.json.data.symbols.includes('INFY'));
});

test('risk analysis returns concentration and diversification insights', async () => {
  const { status, json } = await call('GET', '/api/risk/analysis');
  assert.equal(status, 200);
  const d = json.data;
  assert.ok(Number.isFinite(d.diversificationScore));
  assert.ok(d.diversificationScore >= 0 && d.diversificationScore <= 100);
  assert.ok(Array.isArray(d.alerts));
  assert.ok(Array.isArray(d.explanations));
  assert.match(d.disclaimer, /not financial advice/i);
  assert.ok(d.stocks.every((s) => typeof s.weightOfInvestedPct === 'number'));
});

test('learning center exposes 10 lessons and tracks completion', async () => {
  const list = await call('GET', '/api/learning/lessons');
  assert.equal(list.status, 200);
  assert.ok(list.json.data.lessons.length >= 10);
  assert.ok(list.json.data.lessons.every((l) => l.sections > 0));

  const slug = list.json.data.lessons[0].slug;
  const detail = await call('GET', `/api/learning/lessons/${slug}`);
  assert.equal(detail.status, 200);
  assert.ok(detail.json.data.lesson.content.length >= 3);

  const done = await call('POST', `/api/learning/lessons/${slug}/complete`);
  assert.equal(done.status, 200);
  assert.equal(done.json.data.completed, true);
  assert.ok(done.json.data.progress.completedCount >= 1);
});

test('quizzes never leak answers before submission and are graded server-side', async () => {
  const list = await call('GET', '/api/learning/quizzes');
  assert.equal(list.status, 200);
  assert.ok(list.json.data.quizzes.length >= 8);

  quizSlug = list.json.data.quizzes[0].slug;
  const detail = await call('GET', `/api/learning/quizzes/${quizSlug}`);
  assert.equal(detail.status, 200);

  const questions = detail.json.data.quiz.questions;
  assert.ok(questions.length >= 3);
  assert.ok(
    questions.every((q) => q.answerIndex === undefined && q.explanation === undefined),
    'answers must not be sent before submission'
  );

  // Deliberately answer everything wrong to prove the server does the scoring.
  const wrongAnswers = questions.map(() => -1);
  const submit = await call('POST', '/api/learning/submit', {
    body: { quizSlug, answers: wrongAnswers },
  });
  assert.equal(submit.status, 200);
  assert.equal(submit.json.data.correct, 0);
  assert.equal(submit.json.data.score, 0);
  assert.ok(submit.json.data.results.every((r) => r.explanation));

  // Answers stay hidden from the API, so read them from the DB to verify a
  // perfect submission is graded correctly.
  const Quiz = require('../models/Quiz');
  const quizDoc = await Quiz.findOne({ slug: quizSlug }).lean();
  const perfectAnswers = quizDoc.questions.map((q) => q.answerIndex);

  const detail2 = await call('GET', `/api/learning/quizzes/${quizSlug}`);
  const q2 = detail2.json.data.quiz.questions;
  assert.ok(q2.every((q) => q.correctAnswer === undefined), 'answers stay hidden');

  const perfect = await call('POST', '/api/learning/submit', {
    body: { quizSlug, answers: perfectAnswers },
  });
  assert.equal(perfect.status, 200, JSON.stringify(perfect.json));
  assert.equal(perfect.json.data.score, 100);
  assert.equal(perfect.json.data.passed, true);
  assert.equal(perfect.json.data.bestScore, 100);

  const partial = await call('POST', '/api/learning/submit', {
    body: { quizSlug, answers: [0] },
  });
  assert.equal(partial.status, 400, 'answer count must match question count');
});

test('leaderboard ranks by percentage return', async () => {
  const { status, json } = await call('GET', '/api/leaderboard?period=all&limit=10');
  assert.equal(status, 200);
  assert.equal(json.data.rankedBy, 'portfolio return percentage');
  assert.ok(json.data.entries.length >= 1);
  assert.ok(json.data.you, 'current user should appear in the ranking');

  const returns = json.data.entries.map((e) => e.returnPct);
  const sorted = [...returns].sort((a, b) => b - a);
  assert.deepEqual(returns, sorted, 'entries must be sorted by return, descending');
  assert.equal(json.data.entries[0].rank, 1);

  const weekly = await call('GET', '/api/leaderboard/weekly');
  assert.equal(weekly.status, 200);
  assert.equal(weekly.json.data.period, 'weekly');

  const monthly = await call('GET', '/api/leaderboard/monthly');
  assert.equal(monthly.status, 200);
  assert.equal(monthly.json.data.period, 'monthly');
});

test('all percentage fields are real percentages (not scaled 100x)', async () => {
  // Regression guard: roundPct used to multiply already-converted percentages
  // by another 100, so "+2.45%" showed up as "+245%" everywhere.
  const stocks = await call('GET', '/api/stocks');
  assert.equal(stocks.status, 200);
  stocks.json.data.stocks.forEach((s) => {
    assert.ok(
      Math.abs(s.changePercent) <= 100,
      `${s.symbol} changePercent ${s.changePercent} out of range`
    );
  });

  const overview = await call('GET', '/api/stocks/overview');
  overview.json.data.topGainers.concat(overview.json.data.topLosers).forEach((s) => {
    assert.ok(Math.abs(s.changePercent) <= 100, `mover ${s.symbol} changePercent out of range`);
  });

  const summary = await call('GET', '/api/portfolio/summary');
  assert.ok(Math.abs(summary.json.data.totalPnlPct) <= 1000, 'totalPnlPct out of range');
  assert.ok(Math.abs(summary.json.data.unrealizedPnlPct) <= 1000, 'unrealizedPnlPct out of range');

  const alloc = await call('GET', '/api/portfolio/allocation');
  const pctSum = alloc.json.data.slices.reduce((sum, s) => sum + s.percentage, 0);
  assert.ok(Math.abs(pctSum - 100) < 1, `allocation percentages sum to ${pctSum}`);
  alloc.json.data.slices.forEach((s) => assert.ok(s.percentage >= 0 && s.percentage <= 100));

  const risk = await call('GET', '/api/risk/analysis');
  const r = risk.json.data;
  assert.ok(r.cashPercentage >= 0 && r.cashPercentage <= 100, `cashPercentage ${r.cashPercentage}`);
  assert.ok(
    r.largestHoldingWeightPct >= 0 && r.largestHoldingWeightPct <= 100,
    `largestHoldingWeightPct ${r.largestHoldingWeightPct}`
  );
  r.stocks.forEach((s) => {
    assert.ok(s.weightOfInvestedPct >= 0 && s.weightOfInvestedPct <= 100, `${s.symbol} weight`);
    assert.ok(Math.abs(s.returnPct) <= 1000, `${s.symbol} returnPct ${s.returnPct}`);
  });
  r.sectorAllocation.forEach((s) => {
    assert.ok(s.percentage >= 0 && s.percentage <= 100, `${s.sector} percentage`);
  });

  const lb = await call('GET', '/api/leaderboard?period=all&limit=50');
  lb.json.data.entries.forEach((e) => {
    assert.ok(Math.abs(e.returnPct) <= 1000, `${e.name} returnPct ${e.returnPct}`);
  });
});

test('trading history filters and sorts transactions', async () => {
  const all = await call('GET', '/api/trading/history');
  assert.equal(all.status, 200);
  assert.ok(all.json.data.transactions.length > 0);
  assert.ok(all.json.data.stats.BUY.count > 0);

  const sells = await call('GET', '/api/trading/history?type=SELL');
  assert.equal(sells.status, 200);
  assert.ok(sells.json.data.transactions.every((t) => t.type === 'SELL'));

  const oldest = await call('GET', '/api/trading/history?sort=oldest');
  const dates = oldest.json.data.transactions.map((t) => new Date(t.executedAt).getTime());
  const sorted = [...dates].sort((a, b) => a - b);
  assert.deepEqual(dates, sorted);
});

test('users cannot see another user private portfolio', async () => {
  const reg = await call('POST', '/api/auth/register', {
    body: { name: 'Other Learner', email: otherEmail, password: TEST_PASSWORD },
    auth: null,
  });
  assert.equal(reg.status, 200);
  otherToken = reg.json.data.token;

  const other = await call('GET', '/api/portfolio', { auth: otherToken });
  assert.equal(other.status, 200);
  assert.equal(other.json.data.holdings.length, 0, 'fresh user must start empty');
  assert.equal(other.json.data.cash, 100000);

  const otherTx = await call('GET', '/api/trading/history', { auth: otherToken });
  assert.equal(otherTx.json.data.transactions.length, 0);

  const otherRisk = await call('GET', '/api/risk/analysis', { auth: otherToken });
  assert.ok(otherRisk.json.data.diversificationScore === 0);
});

test('unknown routes return a structured 404', async () => {
  const { status, json } = await call('GET', '/api/definitely-not-a-route');
  assert.equal(status, 404);
  assert.equal(json.success, false);
});
