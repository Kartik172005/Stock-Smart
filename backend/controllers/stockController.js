const Stock = require('../models/Stock');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/response');
const marketData = require('../services/marketData');

/**
 * GET /api/stocks?q=&sector=&sort=
 * Full Indian market watchlist with quotes for every listed stock.
 */
const listStocks = asyncHandler(async (req, res) => {
  const query = String(req.query.q || '').trim();
  const sector = String(req.query.sector || '').trim();
  const sort = String(req.query.sort || 'symbol');

  const filter = {};
  if (sector) filter.sector = sector;
  if (query) {
    const regex = new RegExp(
      query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ symbol: regex }, { name: regex }, { sector: regex }];
  }

  const stocks = await Stock.find(filter).sort({ symbol: 1 }).lean();
  const quotes = await marketData.getQuotes(stocks);

  const sorters = {
    symbol: (a, b) => a.symbol.localeCompare(b.symbol),
    gainers: (a, b) => b.changePercent - a.changePercent,
    losers: (a, b) => a.changePercent - b.changePercent,
    priceHigh: (a, b) => b.price - a.price,
    priceLow: (a, b) => a.price - b.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  quotes.sort(sorters[sort] || sorters.symbol);

  const sectors = (await Stock.distinct('sector')).sort();

  return ok(res, {
    stocks: quotes,
    total: quotes.length,
    sectors,
    source: quotes[0]?.source || 'simulated',
    sourceLabel: quotes[0]?.sourceLabel || 'Simulated data',
    marketOpen: marketData.isMarketOpen(marketData.toIST()),
  });
});

/**
 * GET /api/stocks/overview
 * Benchmarks, breadth, top gainers and top losers for the dashboard.
 */
const overview = asyncHandler(async (req, res) => {
  const stocks = await Stock.find({ isTradable: true }).lean();
  const quotes = await marketData.getQuotes(stocks);
  const data = marketData.getMarketOverview(quotes);
  return ok(res, data);
});

/**
 * GET /api/stocks/:symbol
 */
const getStock = asyncHandler(async (req, res) => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const stock = await Stock.findOne({ symbol });
  if (!stock) throw ApiError.notFound(`Stock ${symbol} is not listed on StockSmart.`);

  const quote = await marketData.getQuote(stock);

  return ok(res, {
    stock: {
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
      industry: stock.industry,
      exchange: stock.exchange,
      description: stock.description,
      marketCapCr: stock.marketCapCr,
      peRatio: stock.peRatio,
      eps: stock.eps,
      dividendYield: stock.dividendYield,
      bookValue: stock.bookValue,
      isTradable: stock.isTradable,
    },
    quote,
  });
});

/**
 * GET /api/stocks/:symbol/history?range=1D|1W|1M|6M|1Y|5Y
 */
const getHistory = asyncHandler(async (req, res) => {
  const symbol = String(req.params.symbol || '').toUpperCase();
  const stock = await Stock.findOne({ symbol });
  if (!stock) throw ApiError.notFound(`Stock ${symbol} is not listed on StockSmart.`);

  const range = String(req.query.range || '1M').toUpperCase();
  const data = marketData.getHistory(stock, range);

  return ok(res, data);
});

module.exports = { listStocks, overview, getStock, getHistory };
