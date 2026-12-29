/**
 * Market data service
 * ------------------------------------------------------------------
 * Pluggable price source for StockSmart.
 *
 *  * If MARKET_DATA_API_KEY (+ provider) is configured, quotes are fetched
 *    from the upstream provider and reported with `source: "live"`.
 *  * Otherwise (the default) a deterministic, seeded simulator generates
 *    realistic Indian market prices. Every payload produced by the simulator
 *    is labelled `source: "simulated"` so simulated quotes are NEVER
 *    presented as live market data.
 *
 * The simulator is deterministic: the same symbol + timestamp always yields
 * the same price for every user, which keeps trades, leaderboards and
 * portfolio valuations perfectly consistent across the whole platform.
 */

const config = require('../config');
const ApiError = require('../utils/ApiError');

/* ------------------------------------------------------------------ */
/* Time helpers (NSE trading window interpreted in IST, UTC+05:30)     */
/* ------------------------------------------------------------------ */

const IST_OFFSET_MS = 330 * 60 * 1000;
const MARKET_OPEN_MIN = 9 * 60 + 15; // 09:15
const MARKET_CLOSE_MIN = 15 * 60 + 30; // 15:30
const HISTORY_EPOCH = '2019-01-01';
const MAX_SERIES_CACHE = 400;

/** Shift a Date so its UTC fields represent IST wall-clock time. */
function toIST(now = new Date()) {
  return new Date(now.getTime() + IST_OFFSET_MS);
}

function istDateKey(istDate) {
  return istDate.toISOString().slice(0, 10);
}

function istMinutes(istDate) {
  return istDate.getUTCHours() * 60 + istDate.getUTCMinutes();
}

function isTradingDayKey(istDate) {
  const wd = istDate.getUTCDay();
  return wd >= 1 && wd <= 5; // Mon-Fri (exchange holidays are not modelled)
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

/**
 * Most recent *completed* NSE session (IST).
 * - After 15:30 on a weekday -> that day
 * - Before the close / on weekends -> previous weekday
 */
function lastSessionKey(istNow) {
  if (isTradingDayKey(istNow) && istMinutes(istNow) >= MARKET_CLOSE_MIN) {
    return istDateKey(istNow);
  }
  let prev = addDays(istNow, -1);
  while (!isTradingDayKey(prev)) prev = addDays(prev, -1);
  return istDateKey(prev);
}

function isMarketOpen(istNow) {
  if (!isTradingDayKey(istNow)) return false;
  const mins = istMinutes(istNow);
  return mins >= MARKET_OPEN_MIN && mins < MARKET_CLOSE_MIN;
}

/** List of trading-day keys from `fromKey` (inclusive) to `toKey` (inclusive). */
function tradingDaysBetween(fromKey, toKey) {
  const days = [];
  // fromKey is always 2019-01-01 (a Tuesday), safe to parse as UTC.
  let cursor = new Date(`${fromKey}T00:00:00Z`);
  const end = new Date(`${toKey}T00:00:00Z`);
  while (cursor.getTime() <= end.getTime()) {
    if (isTradingDayKey(cursor)) days.push(istDateKey(cursor));
    cursor = addDays(cursor, 1);
  }
  return days;
}

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random helpers                                 */
/* ------------------------------------------------------------------ */

function hash32(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic standard-normal sample for a given seed string. */
function gaussian(seedStr) {
  const rnd = mulberry32(hash32(seedStr));
  const u = Math.max(rnd(), 1e-9);
  const v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const round2 = (n) => Math.round(n * 100) / 100;
/** Round an already-converted percentage (e.g. 12.345 -> 12.35). */
const roundPct = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ */
/* Price series                                                        */
/* ------------------------------------------------------------------ */

const seriesCache = new Map();

/**
 * Daily close series for `key` up to and including `sessionKey`.
 * Daily returns are drawn from a per-(key, date) seed, then the whole series
 * is scaled so the most recent close equals `basePrice`.
 */
function getDailySeries(key, basePrice, volatility, sessionKey) {
  const cacheKey = `${key}|${sessionKey}`;
  const cached = seriesCache.get(cacheKey);
  if (cached) return cached;

  const days = tradingDaysBetween(HISTORY_EPOCH, sessionKey);
  const raw = new Array(days.length);
  let price = basePrice;

  for (let i = 0; i < days.length; i += 1) {
    if (i > 0) {
      const dayReturn =
        gaussian(`${key}|${days[i]}`) * volatility + 0.00018; // gentle long-term drift
      price = price * (1 + Math.max(-0.12, Math.min(0.12, dayReturn)));
    }
    raw[i] = price;
  }

  const last = raw[raw.length - 1] || basePrice;
  const scale = basePrice / last;
  const closes = raw.map((p) => round2(p * scale));

  const series = { days, closes };
  if (seriesCache.size >= MAX_SERIES_CACHE) seriesCache.clear();
  seriesCache.set(cacheKey, series);
  return series;
}

/**
 * Intraday price shape for a session.
 * f(0) = 1 (opens at previous close) and f(1) = 1 + r(session) so the live
 * curve always joins the daily close exactly at 15:30.
 */
function intradayFactor(t, sessionReturn, volatility, phase) {
  const amp = volatility * 0.9;
  const wiggle =
    Math.sin(2 * Math.PI * t + phase) +
    0.6 * Math.sin(6 * Math.PI * t + phase * 1.7) +
    0.35 * Math.sin(10 * Math.PI * t + phase * 2.3);
  const envelope = 4 * t * (1 - t);
  return 1 + sessionReturn * t + amp * wiggle * envelope;
}

function sessionReturnFor(key, sessionKey, volatility) {
  return gaussian(`${key}|${sessionKey}`) * volatility + 0.00018;
}

function sessionPhase(key, sessionKey) {
  return mulberry32(hash32(`${key}|${sessionKey}|phase`))() * Math.PI * 2;
}

/* ------------------------------------------------------------------ */
/* Optional live provider                                              */
/* ------------------------------------------------------------------ */

async function fetchFromProvider(symbols) {
  const { provider, apiKey } = config.marketData;
  if (!apiKey || provider !== 'twelvedata' || symbols.length === 0) return null;

  try {
    const url = new URL('https://api.twelvedata.com/quote');
    url.searchParams.set('symbol', symbols.join(','));
    url.searchParams.set('apikey', apiKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = await res.json();
    const rows = Array.isArray(json) ? json : [json];
    const quotes = {};
    rows.forEach((row) => {
      if (row && row.symbol && row.close && !row.status) {
        const price = Number(row.close);
        const prev = Number(row.previous_close || row.previousClose || price);
        if (Number.isFinite(price) && price > 0) {
          quotes[String(row.symbol).toUpperCase()] = {
            price,
            prevClose: Number.isFinite(prev) && prev > 0 ? prev : price,
          };
        }
      }
    });
    return Object.keys(quotes).length > 0 ? quotes : null;
  } catch (error) {
    // Always degrade gracefully to the simulator rather than failing requests.
    // eslint-disable-next-line no-console
    console.warn(`[market] Live provider unavailable (${error.message}); using simulator.`);
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** Human readable label for the active data source. */
function getSourceLabel(live = false) {
  return live ? 'live' : 'simulated';
}

function isLiveConfigured() {
  return Boolean(config.marketData.apiKey) && config.marketData.provider === 'twelvedata';
}

/** Build a full quote object for one stock document. */
function buildSimulatedQuote(stock, now = new Date()) {
  const istNow = toIST(now);
  const sessionKey = lastSessionKey(istNow);
  const { days, closes } = getDailySeries(
    stock.symbol,
    stock.basePrice,
    stock.volatility,
    sessionKey
  );

  const lastIndex = closes.length - 1;
  const lastClose = closes[lastIndex];
  const prevClose = closes[Math.max(0, lastIndex - 1)];
  const openKey = days[days.length - 1];

  let price = lastClose;
  let dayHigh = lastClose;
  let dayLow = lastClose;
  let open = round2(lastClose * (1 + sessionReturnFor(stock.symbol, days[Math.max(0, lastIndex - 1)], stock.volatility) * 0.35));

  if (isMarketOpen(istNow)) {
    const mins = istMinutes(istNow);
    const t = (mins - MARKET_OPEN_MIN) / (MARKET_CLOSE_MIN - MARKET_OPEN_MIN);
    const rToday = sessionReturnFor(stock.symbol, sessionKey, stock.volatility);
    const phase = sessionPhase(stock.symbol, sessionKey);
    const at = (tt) => lastClose * intradayFactor(tt, rToday, stock.volatility, phase);

    price = round2(at(t));
    open = round2(at(0.001));
    dayHigh = -Infinity;
    dayLow = Infinity;
    for (let tt = 0; tt <= t + 1e-9; tt += 0.04) {
      const v = at(tt);
      if (v > dayHigh) dayHigh = v;
      if (v < dayLow) dayLow = v;
    }
    dayHigh = round2(Math.max(dayHigh, price));
    dayLow = round2(Math.min(dayLow, price));
  } else {
    const dayReturn = sessionReturnFor(stock.symbol, openKey, stock.volatility);
    const span = Math.abs(dayReturn) + stock.volatility * 1.4;
    open = round2(prevClose * (1 + dayReturn * 0.3));
    dayHigh = round2(Math.max(lastClose, open, prevClose * (1 + span)));
    dayLow = round2(Math.min(lastClose, open, prevClose * (1 - span)));
  }

  const referenceClose = isMarketOpen(istNow) ? lastClose : prevClose;
  const change = price - referenceClose;
  const changePercent = referenceClose > 0 ? (change / referenceClose) * 100 : 0;

  const last52 = closes.slice(-252);
  const volumeSeed = mulberry32(hash32(`${stock.symbol}|${openKey}|vol`))();
  const volume = Math.round(
    (500000 + (stock.marketCapCr || 10000) * 12) * (0.55 + volumeSeed * 0.9) *
      (1 + Math.min(Math.abs(changePercent), 10) / 12)
  );

  return {
    symbol: stock.symbol,
    name: stock.name,
    sector: stock.sector,
    exchange: stock.exchange,
    price,
    lastClose: round2(lastClose),
    previousClose: referenceClose,
    open: round2(open),
    dayHigh,
    dayLow,
    change: round2(change),
    changePercent: roundPct(changePercent),
    volume,
    week52High: round2(Math.max(...last52)),
    week52Low: round2(Math.min(...last52)),
    marketCapCr: stock.marketCapCr,
    peRatio: stock.peRatio,
    eps: stock.eps,
    dividendYield: stock.dividendYield,
    bookValue: stock.bookValue,
    isTradable: stock.isTradable,
    marketOpen: isMarketOpen(istNow),
    source: 'simulated',
    sourceLabel: 'Simulated data',
    asOf: now.toISOString(),
  };
}

/**
 * Quote one or many stocks. Applies live provider data when configured and
 * always reports which source produced the numbers.
 */
async function getQuotes(stocks, now = new Date()) {
  const list = Array.isArray(stocks) ? stocks : [stocks];
  const quotes = list.map((stock) => buildSimulatedQuote(stock, now));

  if (isLiveConfigured()) {
    const liveQuotes = await fetchFromProvider(quotes.map((q) => q.symbol));
    if (liveQuotes) {
      quotes.forEach((q) => {
        const live = liveQuotes[q.symbol];
        if (live) {
          q.lastClose = round2(live.prevClose);
          q.price = round2(live.price);
          q.previousClose = round2(live.prevClose);
          q.change = round2(q.price - q.previousClose);
          q.changePercent = roundPct(
            q.previousClose > 0 ? ((q.price - q.previousClose) / q.previousClose) * 100 : 0
          );
          q.source = 'live';
          q.sourceLabel = 'Live market data';
        }
      });
    }
  }

  return quotes;
}

async function getQuote(stock, now = new Date()) {
  const [quote] = await getQuotes([stock], now);
  return quote;
}

/**
 * Historical prices for a symbol.
 * ranges: 1D | 1W | 1M | 6M | 1Y | 5Y
 */
function getHistory(stock, range = '1M', now = new Date()) {
  const allowed = ['1D', '1W', '1M', '6M', '1Y', '5Y'];
  const active = allowed.includes(range) ? range : '1M';
  const istNow = toIST(now);
  const sessionKey = lastSessionKey(istNow);
  const { days, closes } = getDailySeries(
    stock.symbol,
    stock.basePrice,
    stock.volatility,
    sessionKey
  );

  let points = [];

  if (active === '1D') {
    const lastClose = closes[closes.length - 1];
    const openNow = isMarketOpen(istNow);
    const rToday = sessionReturnFor(
      stock.symbol,
      openNow ? sessionKey : days[days.length - 1],
      stock.volatility
    );
    const phase = sessionPhase(
      stock.symbol,
      openNow ? sessionKey : days[days.length - 1]
    );
    const endMin = openNow ? istMinutes(istNow) : MARKET_CLOSE_MIN;
    const step = 5;

    for (let m = MARKET_OPEN_MIN; m <= endMin; m += step) {
      const t = (m - MARKET_OPEN_MIN) / (MARKET_CLOSE_MIN - MARKET_OPEN_MIN);
      const price = round2(lastClose * intradayFactor(t, rToday, stock.volatility, phase));
      const hour = String(Math.floor(m / 60)).padStart(2, '0');
      const minute = String(m % 60).padStart(2, '0');
      points.push({ t: `${sessionKey}T${hour}:${minute}:00+05:30`, p: price });
    }
    if (points.length === 0) {
      points = [{ t: `${sessionKey}T09:15:00+05:30`, p: lastClose }];
    }
  } else {
    const windowDays = { '1W': 5, '1M': 22, '6M': 126, '1Y': 252, '5Y': 1260 }[active];
    const start = Math.max(0, closes.length - windowDays);
    for (let i = start; i < closes.length; i += 1) {
      points.push({ t: `${days[i]}T15:30:00+05:30`, p: closes[i] });
    }
  }

  return {
    symbol: stock.symbol,
    range: active,
    points,
    source: 'simulated',
    sourceLabel: 'Simulated data',
    marketOpen: isMarketOpen(istNow),
    asOf: now.toISOString(),
  };
}

/** Synthetic benchmark indices, clearly labelled as simulated. */
function getIndexSeries(indexKey, basePrice, volatility, now = new Date()) {
  const istNow = toIST(now);
  const sessionKey = lastSessionKey(istNow);
  const { closes } = getDailySeries(indexKey, basePrice, volatility, sessionKey);
  const lastClose = closes[closes.length - 1];
  const prevClose = closes[closes.length - 2] || lastClose;

  let price = lastClose;
  let referenceClose = prevClose;
  if (isMarketOpen(istNow)) {
    const mins = istMinutes(istNow);
    const t = (mins - MARKET_OPEN_MIN) / (MARKET_CLOSE_MIN - MARKET_OPEN_MIN);
    const rToday = sessionReturnFor(indexKey, sessionKey, volatility);
    const phase = sessionPhase(indexKey, sessionKey);
    price = round2(lastClose * intradayFactor(t, rToday, volatility, phase));
    referenceClose = lastClose;
  }

  const change = price - referenceClose;
  return {
    name: indexKey === 'NIFTY50' ? 'NIFTY 50' : 'SENSEX',
    symbol: indexKey,
    value: round2(price),
    change: round2(change),
    changePercent: roundPct(referenceClose > 0 ? (change / referenceClose) * 100 : 0),
    source: 'simulated',
    sourceLabel: 'Simulated data',
  };
}

/**
 * Market overview: benchmark indices, breadth and movers for the watchlist UI.
 * @param {Array} quotes - pre-built quotes for every tradable stock
 */
function getMarketOverview(quotes, now = new Date()) {
  const sorted = [...quotes].sort((a, b) => b.changePercent - a.changePercent);
  const advancers = quotes.filter((q) => q.changePercent > 0).length;
  const decliners = quotes.filter((q) => q.changePercent < 0).length;
  const unchanged = quotes.length - advancers - decliners;

  return {
    indices: [
      getIndexSeries('NIFTY50', 24850, 0.0072, now),
      getIndexSeries('SENSEX', 81350, 0.007, now),
    ],
    breadth: { advancers, decliners, unchanged, total: quotes.length },
    topGainers: sorted.slice(0, 5),
    topLosers: sorted.slice(-5).reverse(),
    marketOpen: isMarketOpen(toIST(now)),
    source: 'simulated',
    sourceLabel: 'Simulated data',
    asOf: now.toISOString(),
  };
}

async function requireTradableStock(stockDoc) {
  if (!stockDoc) throw ApiError.notFound('Stock not found.');
  if (stockDoc.isTradable === false) {
    throw ApiError.badRequest(`${stockDoc.symbol} is currently not tradable.`);
  }
  return stockDoc;
}

module.exports = {
  getQuote,
  getQuotes,
  getHistory,
  getMarketOverview,
  isMarketOpen,
  isLiveConfigured,
  getSourceLabel,
  toIST,
  istDateKey,
  MARKET_OPEN_MIN,
  MARKET_CLOSE_MIN,
};
