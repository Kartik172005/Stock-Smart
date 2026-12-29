import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Layers,
  LineChart,
  PieChart,
  RefreshCw,
  Scale,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAsync, useDocumentTitle } from '../hooks';
import { portfolioApi, stockApi, watchlistApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import { Badge, ChangeBadge, PnlText } from '../components/ui/Badge';
import { ErrorState, PageLoader, EmptyState, Skeleton } from '../components/ui/States';
import TradeModal from '../components/trade/TradeModal';
import { PriceChart } from '../charts';
import { DataSourceNote, MarketStatus } from '../layout/Topbar';
import {
  cn,
  formatINR,
  formatMarketCap,
  formatPercent,
  formatShares,
} from '../utils/format';
import { STOCK_RANGES } from '../utils/constants';

const RANGE_DEFAULT = '1M';

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-lg border border-line bg-base px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p
        className={cn(
          'mt-0.5 text-sm font-semibold text-ink tabular',
          tone === 'up' && 'text-up',
          tone === 'down' && 'text-down'
        )}
      >
        {value}
      </p>
    </div>
  );
}

export default function StockDetail() {
  const { symbol: rawSymbol } = useParams();
  const symbol = String(rawSymbol || '').toUpperCase();
  const navigate = useNavigate();
  useDocumentTitle(symbol);

  const [range, setRange] = useState(RANGE_DEFAULT);
  const [trade, setTrade] = useState(null);

  const loadDetail = useCallback(() => stockApi.detail(symbol), [symbol]);
  const { data: detail, loading, error, reload } = useAsync(loadDetail, [symbol]);

  const loadHistory = useCallback(() => stockApi.history(symbol, range), [symbol, range]);
  const {
    data: history,
    loading: historyLoading,
    error: historyError,
    reload: reloadHistory,
  } = useAsync(loadHistory, [symbol, range]);

  const loadPosition = useCallback(async () => {
    const [summary, watch] = await Promise.all([portfolioApi.summary(), watchlistApi.list()]);
    return {
      holding: summary.holdings.find((h) => h.symbol === symbol) || null,
      wallet: { balance: summary.cash },
      watched: watch.symbols.includes(symbol),
    };
  }, [symbol]);

  const {
    data: position,
    loading: positionLoading,
    reload: reloadPosition,
  } = useAsync(loadPosition, [symbol]);

  if (loading && !detail) return <PageLoader label={`Loading ${symbol}…`} />;
  if (error && !detail) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate('/market')}>
          <ArrowLeft size={14} /> Back to market
        </Button>
        <ErrorState error={error} onRetry={reload} title={`Could not load ${symbol}`} />
      </div>
    );
  }

  const quote = detail.quote;
  const stock = detail.stock;
  const holding = position?.holding;
  const watched = position?.watched;

  const positionValue = holding ? holding.currentValue : 0;
  const positionInvested = holding ? holding.invested : 0;
  const positionPnl = holding ? holding.unrealizedPnl : 0;

  async function toggleWatchlist() {
    try {
      if (watched) await watchlistApi.remove(symbol);
      else await watchlistApi.add(symbol);
      reloadPosition(true);
      toast.success(watched ? `${symbol} removed from watchlist` : `${symbol} added to watchlist`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/market')} aria-label="Back">
            <ArrowLeft size={16} />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">{stock.symbol}</h1>
              <Badge tone="brand">{stock.exchange}</Badge>
              <Badge>{stock.sector}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-muted">{stock.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={toggleWatchlist}>
            <Star
              size={15}
              fill={watched ? 'currentColor' : 'none'}
              className={watched ? 'text-warning' : ''}
            />
            {watched ? 'Watching' : 'Watchlist'}
          </Button>
          <Button
            variant="success"
            size="sm"
            onClick={() => setTrade({ mode: 'BUY' })}
            disabled={!quote?.isTradable}
          >
            <TrendingUp size={15} /> Buy
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setTrade({ mode: 'SELL' })}
            disabled={!holding || holding.quantity === 0}
            title={holding ? 'Sell shares' : 'You do not own this stock yet'}
          >
            <TrendingDown size={15} /> Sell
          </Button>
        </div>
      </div>

      {/* Quote card */}
      <Panel>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Current price
            </p>
            <div className="mt-1 flex items-end gap-3">
              <p className="text-4xl font-extrabold tracking-tight text-ink tabular">
                {formatINR(quote.price)}
              </p>
              <ChangeBadge value={quote.changePercent} className="mb-1.5" />
            </div>
            <p
              className={cn(
                'mt-1 text-sm tabular',
                quote.change >= 0 ? 'text-up' : 'text-down'
              )}
            >
              {quote.change >= 0 ? '+' : ''}
              {formatINR(quote.change)} from previous close ({formatINR(quote.previousClose)})
            </p>
          </div>

          <div className="flex items-center gap-3">
            <MarketStatus open={quote.marketOpen} />
            <Button variant="ghost" size="sm" onClick={() => reload()} title="Refresh quote">
              <RefreshCw size={14} />
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Open" value={formatINR(quote.open)} />
          <Stat label="Day high" value={formatINR(quote.dayHigh)} tone="up" />
          <Stat label="Day low" value={formatINR(quote.dayLow)} tone="down" />
          <Stat label="Prev close" value={formatINR(quote.previousClose)} />
          <Stat label="52W high" value={formatINR(quote.week52High)} />
          <Stat label="52W low" value={formatINR(quote.week52Low)} />
        </div>

        <DataSourceNote source={quote.source} className="mt-3" />
      </Panel>

      {/* Chart + position */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Price chart"
            subtitle={`Historical ${range} prices`}
            action={
              <div className="flex items-center gap-2">
                <Tabs
                  size="sm"
                  value={range}
                  onChange={setRange}
                  options={STOCK_RANGES}
                />
              </div>
            }
          />

          {historyLoading ? (
            <Skeleton className="h-[320px] w-full rounded-lg" />
          ) : historyError ? (
            <ErrorState error={historyError} onRetry={reloadHistory} className="border-0 py-8" />
          ) : (
            <PriceChart points={history?.points || []} range={range} height={320} />
          )}

          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Stat
              label="Range return"
              value={(() => {
                const pts = history?.points || [];
                if (pts.length < 2) return '—';
                const first = pts[0].p;
                const last = pts[pts.length - 1].p;
                const pct = ((last - first) / first) * 100;
                return formatPercent(pct);
              })()}
              tone={
                (history?.points?.length || 0) > 1 &&
                history.points[history.points.length - 1].p >= history.points[0].p
                  ? 'up'
                  : 'down'
              }
            />
            <Stat
              label="Points"
              value={String(history?.points?.length ?? 0)}
            />
            <Stat label="Tradable" value={stock.isTradable ? 'Yes' : 'Suspended'} />
            <Stat label="Currency" value="INR" />
          </div>
        </Panel>

        <div className="space-y-5">
          {/* Your position */}
          <Panel>
            <SectionHeader
              title="Your position"
              subtitle="From your virtual portfolio"
              action={
                <Link to="/portfolio" className="text-xs font-semibold text-brand hover:underline">
                  Portfolio
                </Link>
              }
            />

            {positionLoading ? (
              <Skeleton className="h-24 w-full rounded-lg" />
            ) : holding ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-line bg-base p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted">Market value</span>
                    <span className="font-bold text-ink tabular">
                      {formatINR(positionValue)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-xs text-muted">Invested</span>
                    <span className="font-semibold text-ink tabular">
                      {formatINR(positionInvested)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-xs text-muted">Unrealised P/L</span>
                    <span className="font-bold tabular">
                      <PnlText value={positionPnl} />
                      <span className="ml-1 text-xs">
                        ({formatPercent(holding.unrealizedPnlPct)})
                      </span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Stat label="Shares" value={formatShares(holding.quantity)} />
                  <Stat label="Avg price" value={formatINR(holding.averagePrice)} />
                  <Stat label="Current price" value={formatINR(holding.currentPrice)} />
                  <Stat
                    label="Day change"
                    value={formatPercent(holding.dayChangePct)}
                    tone={holding.dayChangePct >= 0 ? 'up' : 'down'}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="success"
                    className="flex-1"
                    onClick={() => setTrade({ mode: 'BUY' })}
                  >
                    Add more
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-1"
                    onClick={() => setTrade({ mode: 'SELL' })}
                  >
                    Sell
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Briefcase}
                title="No position yet"
                description={`You do not own any ${stock.symbol} shares. Buy some to track your returns here.`}
                className="border-0 p-6"
                action={
                  <Button size="sm" onClick={() => setTrade({ mode: 'BUY' })}>
                    Buy {stock.symbol}
                  </Button>
                }
              />
            )}
          </Panel>

          {/* Fundamentals */}
          <Panel>
            <SectionHeader title="Key statistics" subtitle="Illustrative reference figures" />
            <div className="grid grid-cols-2 gap-2.5">
              <Stat label="Market cap" value={formatMarketCap(stock.marketCapCr)} />
              <Stat label="P/E ratio" value={stock.peRatio > 0 ? stock.peRatio.toFixed(1) : '—'} />
              <Stat label="EPS" value={stock.eps > 0 ? `₹${stock.eps.toFixed(2)}` : '—'} />
              <Stat
                label="Dividend yield"
                value={stock.dividendYield > 0 ? `${stock.dividendYield.toFixed(2)}%` : '—'}
              />
              <Stat label="Book value" value={stock.bookValue > 0 ? `₹${stock.bookValue.toFixed(2)}` : '—'} />
              <Stat label="Industry" value={stock.industry || '—'} />
            </div>
          </Panel>
        </div>
      </div>

      {/* About */}
      <Panel>
        <SectionHeader
          title={`About ${stock.name}`}
          action={<Badge tone="neutral" icon={Layers}>{stock.sector}</Badge>}
        />
        <p className="text-sm leading-relaxed text-muted">{stock.description}</p>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <LineChart size={13} /> Data source: {quote.sourceLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <BarChart3 size={13} /> Exchange: {stock.exchange}
          </span>
          <span className="flex items-center gap-1.5">
            <Scale size={13} /> Educational reference data
          </span>
          <span className="flex items-center gap-1.5">
            <PieChart size={13} /> Paper trading only
          </span>
        </div>
      </Panel>

      {trade && (
        <TradeModal
          open
          symbol={symbol}
          initialMode={trade.mode}
          onClose={() => setTrade(null)}
          onExecuted={() => {
            reloadPosition();
            reload();
          }}
        />
      )}
    </div>
  );
}
