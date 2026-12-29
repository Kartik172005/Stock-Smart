import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Briefcase,
  IndianRupee,
  LineChart,
  PieChart as PieChartIcon,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { portfolioApi, stockApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import { ChangeBadge, PnlText } from '../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState, TableSkeleton } from '../components/ui/States';
import TradeModal from '../components/trade/TradeModal';
import { AllocationPie, HoldingsBar, PortfolioValueChart } from '../charts';
import { DataSourceNote } from '../layout/Topbar';
import { cn, formatINR, formatPercent, formatShares } from '../utils/format';

export default function Portfolio() {
  useDocumentTitle('Portfolio');
  const navigate = useNavigate();
  const [trade, setTrade] = useState(null);

  const load = useCallback(async () => {
    const [summary, allocation, quotes] = await Promise.all([
      portfolioApi.summary(),
      portfolioApi.allocation(),
      stockApi.list(),
    ]);
    return { summary, allocation, universe: quotes.stocks };
  }, []);

  const { data, loading, error, reload } = useAsync(load, []);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="panel p-5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-3 h-7 w-28" />
            </div>
          ))}
        </div>
        <TableSkeleton rows={4} cols={6} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load your portfolio" />;
  }

  const s = data.summary;
  const hasHoldings = s.holdings.length > 0;

  function changeFor(symbol) {
    const stock = data.universe.find((item) => item.symbol === symbol);
    return stock ? stock.changePercent : 0;
  }

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Portfolio value"
          value={formatINR(s.totalValue)}
          delta={formatPercent(s.totalPnlPct)}
          deltaLabel="vs starting balance"
          icon={LineChart}
          tone={s.totalPnl >= 0 ? 'up' : 'down'}
        />
        <StatCard label="Invested amount" value={formatINR(s.investedValue)} icon={Briefcase} />
        <StatCard
          label="Available cash"
          value={formatINR(s.cash)}
          icon={Wallet}
          sub={`${data.allocation.cashPercentage}% idle`}
        />
        <StatCard
          label="Unrealised P/L"
          value={formatINR(s.unrealizedPnl)}
          delta={formatPercent(s.unrealizedPnlPct)}
          deltaLabel="open positions"
          icon={s.unrealizedPnl >= 0 ? TrendingUp : TrendingDown}
          tone={s.unrealizedPnl >= 0 ? 'up' : 'down'}
        />
        <StatCard
          label="Realised P/L"
          value={formatINR(s.realizedPnl)}
          deltaLabel="locked in from sells"
          icon={IndianRupee}
          tone={s.realizedPnl > 0 ? 'up' : s.realizedPnl < 0 ? 'down' : 'default'}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Portfolio value over time"
            subtitle="Daily snapshots captured by the platform"
            action={
              <Button variant="ghost" size="sm" onClick={() => reload(true)} title="Refresh">
                <RefreshCw size={14} />
              </Button>
            }
          />
          <PortfolioValueChart history={s.valueHistory} referenceValue={s.startingBalance} />
        </Panel>

        <Panel>
          <SectionHeader title="Allocation" subtitle="Holdings vs cash" />
          {hasHoldings || s.cash > 0 ? (
            <AllocationPie slices={data.allocation.slices} height={264} />
          ) : (
            <EmptyState
              icon={PieChartIcon}
              title="Nothing allocated yet"
              description="Your capital is fully in cash until you place your first order."
              className="border-0 p-6"
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Holdings table */}
        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Stock holdings"
            subtitle={`${s.holdingsCount} open position${s.holdingsCount === 1 ? '' : 's'}`}
            action={
              <Button size="sm" onClick={() => navigate('/market')}>
                <TrendingUp size={14} /> Add stocks
              </Button>
            }
          />

          {!hasHoldings ? (
            <EmptyState
              icon={Briefcase}
              title="No holdings yet"
              description="Buy stocks from the market page and they will appear here with live valuation."
              className="border-0"
              action={
                <Button size="sm" onClick={() => navigate('/market')}>
                  Explore stocks
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    {['Stock', 'Qty', 'Avg price', 'LTP', 'Invested', 'Value', 'Return', ''].map(
                      (head, index) => (
                        <th
                          key={`${head}-${index}`}
                          className={cn(
                            'py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-muted',
                            index > 0 && 'text-right'
                          )}
                        >
                          {head}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {s.holdings.map((holding) => (
                    <tr
                      key={holding.symbol}
                      className="transition-colors hover:bg-brand/6"
                    >
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/market/${holding.symbol}`)}
                          className="text-left"
                        >
                          <span className="block font-bold text-ink hover:text-brand">
                            {holding.symbol}
                          </span>
                          <span className="block truncate text-xs text-muted">{holding.name}</span>
                        </button>
                      </td>

                      <td className="py-3 pr-3 text-right text-ink tabular">
                        {formatShares(holding.quantity)}
                      </td>
                      <td className="py-3 pr-3 text-right text-muted tabular">
                        {formatINR(holding.averagePrice)}
                      </td>
                      <td className="py-3 pr-3 text-right text-ink tabular">
                        {formatINR(holding.currentPrice)}
                        <span className="mt-0.5 block">
                          <ChangeBadge value={changeFor(holding.symbol)} size="sm" />
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-right text-muted tabular">
                        {formatINR(holding.invested)}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-ink tabular">
                        {formatINR(holding.currentValue)}
                      </td>
                      <td className="py-3 pr-3 text-right">
                        <PnlText value={holding.unrealizedPnl} />
                        <span
                          className={cn(
                            'mt-0.5 block text-[11px] tabular',
                            holding.unrealizedPnlPct > 0
                              ? 'text-up'
                              : holding.unrealizedPnlPct < 0
                                ? 'text-down'
                                : 'text-muted'
                          )}
                        >
                          {formatPercent(holding.unrealizedPnlPct)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => setTrade({ symbol: holding.symbol, mode: 'BUY' })}
                          >
                            Buy
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setTrade({ symbol: holding.symbol, mode: 'SELL' })}
                          >
                            Sell
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* Breakdown */}
        <Panel>
          <SectionHeader
            title="Holdings breakdown"
            subtitle="Current market value by stock"
            action={<Activity size={15} className="text-muted" />}
          />

          {hasHoldings ? (
            <>
              <HoldingsBar
                rows={s.holdings.map((h) => ({
                  symbol: h.symbol,
                  name: h.name,
                  value: h.currentValue,
                  invested: h.invested,
                  returnPct: h.unrealizedPnlPct,
                }))}
                height={240}
              />

              <div className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
                <Row label="Total value" value={formatINR(s.totalValue)} />
                <Row label="Total invested" value={formatINR(s.investedValue)} />
                <Row label="Idle cash" value={formatINR(s.cash)} />
                <Row label="Open positions" value={String(s.holdingsCount)} />
                <Row
                  label="Day's P/L"
                  value={formatINR(s.dayPnl)}
                  tone={s.dayPnl > 0 ? 'up' : s.dayPnl < 0 ? 'down' : 'muted'}
                />
                <Row
                  label="Total P/L"
                  value={formatINR(s.totalPnl)}
                  tone={s.totalPnl > 0 ? 'up' : s.totalPnl < 0 ? 'down' : 'muted'}
                />
              </div>
            </>
          ) : (
            <EmptyState
              icon={ArrowLeftRight}
              title="Nothing to break down"
              description="Once you buy a stock, this chart shows how your capital is distributed."
              className="border-0 p-6"
            />
          )}

          <DataSourceNote source="simulated" className="mt-4" />
        </Panel>
      </div>

      {trade && (
        <TradeModal
          open
          symbol={trade.symbol}
          initialMode={trade.mode}
          onClose={() => setTrade(null)}
          onExecuted={() => reload(true)}
        />
      )}
    </div>
  );
}

function Row({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span
        className={cn(
          'font-semibold text-ink tabular',
          tone === 'up' && 'text-up',
          tone === 'down' && 'text-down'
        )}
      >
        {value}
      </span>
    </div>
  );
}
