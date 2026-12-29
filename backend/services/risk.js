/**
 * Educational risk analysis.
 *
 * These indicators are teaching aids - concentration warnings, diversification
 * scoring and plain-language explanations. They are explicitly NOT financial
 * predictions, advice or guarantees, and the API says so in every response.
 */

const mongoose = require('mongoose');
const Holding = require('../models/Holding');
const Stock = require('../models/Stock');
const marketData = require('./marketData');
const { getPortfolioSummary } = require('./portfolio');

const round2 = (n) => Math.round(n * 100) / 100;
/** Round an already-converted percentage (e.g. 12.345 -> 12.35). */
const roundPct = (n) => Math.round(n * 100) / 100;

const DISCLAIMER =
  'Educational indicators only. These figures describe your current paper-trading portfolio and are not financial advice, predictions or guarantees of future returns.';

/**
 * @param {string} userId
 * @param {Date} now
 */
async function getRiskAnalysis(userId, now = new Date()) {
  const summary = await getPortfolioSummary(userId, now);

  const holdings = summary.holdings;
  const investedCapital = summary.investedValue;
  const totalValue = summary.totalValue;

  // ---- Stock level weights ---------------------------------------
  const stocks = await Stock.find({
    symbol: { $in: holdings.map((h) => h.symbol) },
  }).lean();
  const stockMap = new Map(stocks.map((s) => [s.symbol, s]));

  const analysed = holdings.map((h) => {
    const weightOfInvested = investedCapital > 0 ? (h.invested / investedCapital) * 100 : 0;
    const weightOfPortfolio = totalValue > 0 ? (h.currentValue / totalValue) * 100 : 0;
    return {
      symbol: h.symbol,
      name: h.name,
      sector: stockMap.get(h.symbol)?.sector || 'Others',
      invested: h.invested,
      currentValue: h.currentValue,
      weightOfInvestedPct: roundPct(weightOfInvested),
      weightOfPortfolioPct: roundPct(weightOfPortfolio),
      returnPct: h.unrealizedPnlPct,
      isConcentrated: weightOfInvested > 50,
    };
  });

  const byWeight = [...analysed].sort((a, b) => b.currentValue - a.currentValue);

  // ---- Concentration alerts ---------------------------------------
  const concentrated = analysed.filter((s) => s.isConcentrated);
  const alerts = [];

  if (concentrated.length > 0) {
    concentrated.forEach((s) => {
      alerts.push({
        level: 'high',
        code: 'CONCENTRATION_HIGH',
        title: `High concentration in ${s.symbol}`,
        message: `${s.symbol} accounts for ${s.weightOfInvestedPct}% of your invested capital (limit for a healthy beginner portfolio is 50%). If this stock falls sharply, most of your portfolio falls with it.`,
      });
    });
  } else if (analysed.length === 1) {
    alerts.push({
      level: 'high',
      code: 'SINGLE_STOCK',
      title: 'Entire portfolio in one stock',
      message:
        'All of your invested capital sits in a single company. One bad news day can wipe out most of your paper portfolio. Try spreading capital across 4-6 stocks from different sectors.',
    });
  } else if (analysed.some((s) => s.weightOfInvestedPct > 35)) {
    const worst = analysed.reduce((a, b) =>
      a.weightOfInvestedPct > b.weightOfInvestedPct ? a : b
    );
    alerts.push({
      level: 'medium',
      code: 'CONCENTRATION_MEDIUM',
      title: `${worst.symbol} is a large slice of your portfolio`,
      message: `${worst.symbol} makes up ${worst.weightOfInvestedPct}% of invested capital. Consider trimming it below 35% to reduce single-stock risk.`,
    });
  }

  if (holdings.length === 0) {
    alerts.push({
      level: 'info',
      code: 'NO_POSITIONS',
      title: 'No open positions yet',
      message:
        'You have not bought any stocks yet, so there is no market risk in your portfolio. Explore the Market page to start practising.',
    });
  } else if (holdings.length < 4) {
    alerts.push({
      level: 'medium',
      code: 'FEW_HOLDINGS',
      title: 'Portfolio is not well diversified yet',
      message: `You hold ${holdings.length} stock(s). Holding 4-6 stocks across unrelated sectors usually smooths out volatility.`,
    });
  }

  // ---- Sector level concentration ---------------------------------
  const sectorTotals = {};
  analysed.forEach((s) => {
    sectorTotals[s.sector] = (sectorTotals[s.sector] || 0) + s.currentValue;
  });
  const topSector = Object.entries(sectorTotals).sort((a, b) => b[1] - a[1])[0];
  if (topSector && totalValue > 0) {
    const pct = (topSector[1] / totalValue) * 100;
    if (pct > 60) {
      alerts.push({
        level: 'medium',
        code: 'SECTOR_CONCENTRATION',
        title: `${topSector[0]} sector exposure is ${roundPct(pct)}%`,
        message: `More than 60% of your portfolio value is in the ${topSector[0]} sector. Sector-wide bad news would hit every holding at once.`,
      });
    }
  }

  if (summary.cash / (totalValue || 1) > 0.6 && holdings.length > 0) {
    alerts.push({
      level: 'info',
      code: 'HIGH_CASH',
      title: 'Large cash allocation',
      message: `${roundPct((summary.cash / (totalValue || 1)) * 100)}% of your portfolio is idle virtual cash. That lowers risk but also lowers potential learning returns - deploy it gradually.`,
    });
  }

  // ---- Diversification score (0-100) ------------------------------
  // Normalised Herfindahl index over stock weights: 0 = one stock,
  // 100 = perfectly equal allocation across all held stocks.
  const weights = analysed.map((s) =>
    investedCapital > 0 ? s.invested / investedCapital : 0
  );
  const n = weights.length;
  let diversificationScore = 0;
  if (n > 1) {
    const hhi = weights.reduce((sum, w) => sum + w * w, 0);
    diversificationScore = roundPct(((1 - hhi) / (1 - 1 / n)) * 100);
    diversificationScore = Math.max(0, Math.min(100, diversificationScore));
  }

  const riskLevel =
    n === 0
      ? 'Not applicable'
      : diversificationScore >= 70
        ? 'Low'
        : diversificationScore >= 40
          ? 'Moderate'
          : 'High';

  const scoreLabel =
    diversificationScore >= 70
      ? 'Well diversified'
      : diversificationScore >= 40
        ? 'Moderately concentrated'
        : 'Highly concentrated';

  const highestWeight = byWeight[0]?.weightOfInvestedPct || 0;

  return {
    riskLevel,
    diversificationScore,
    scoreLabel,
    holdingsCount: n,
    investedCapital: round2(investedCapital),
    cashPercentage: totalValue > 0 ? roundPct((summary.cash / totalValue) * 100) : 100,
    largestHolding: byWeight[0] || null,
    largestHoldingWeightPct: roundPct(highestWeight),
    concentrationLimitPct: 50,
    exceedsConcentrationLimit: highestWeight > 50,
    stocks: analysed.sort((a, b) => b.currentValue - a.currentValue),
    sectorAllocation: Object.entries(sectorTotals)
      .map(([sector, value]) => ({
        sector,
        value: round2(value),
        percentage: totalValue > 0 ? roundPct((value / totalValue) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value),
    alerts,
    explanations: [
      'Concentration risk: putting more than half of your capital into one company means your result depends on a single business, not on the market.',
      'Diversification: spreading money across stocks from different sectors reduces the impact of any one company performing badly.',
      'The diversification score is a simple 0-100 measure of how evenly your capital is spread. It is a learning tool, not a forecast.',
      'Unrealised P/L changes with every tick of the market; realised P/L is locked in only after you sell.',
      'Past performance - real or simulated - never guarantees future returns.',
    ],
    disclaimer: DISCLAIMER,
    asOf: now.toISOString(),
  };
}

module.exports = { getRiskAnalysis, DISCLAIMER };
