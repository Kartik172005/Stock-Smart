import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Briefcase,
  GraduationCap,
  IndianRupee,
  Layers,
  PieChart as PieChartIcon,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wallet,
  Activity,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { portfolioApi, stockApi, tradingApi } from '../services/endpoints';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import { Panel, SectionHeader } from '../components/ui/Panel';
import { CardSkeleton, ErrorState, EmptyState } from '../components/ui/States';
import { ChangeBadge, Badge } from '../components/ui/Badge';
import Tabs from '../components/ui/Tabs';
import MoverList from '../components/market/MoverList';
import TransactionList from '../components/transactions/TransactionList';
import { AllocationPie, PortfolioValueChart } from '../charts';
import { DataSourceNote, MarketStatus } from '../layout/Topbar';
import { formatINR, formatPercent, pnlClass } from '../utils/format';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const navigate = useNavigate();
  const [moverTab, setMoverTab] = useState('gainers');

  const load = useCallback(async () => {
    const [summary, allocation, overview, transactions] = await Promise.all([
      portfolioApi.summary(),
      portfolioApi.allocation(),
      stockApi.overview(),
      tradingApi.history({ limit: 6 }),
    ]);
    return { summary, allocation, overview, transactions: transactions.transactions || [] };
  }, []);

  const { data, loading, error, reload } = useAsync(load, []);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="panel p-5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-3 h-7 w-32" />
              <div className="skeleton mt-3 h-3 w-20" />
            </div>
          ))}
        </div>
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load your dashboard" />;
  }

  const s = data.summary;
  const overview = data.overview;
  const allocation = data.allocation;
  const movers = moverTab === 'gainers' ? overview.topGainers : overview.topLosers;

  return (
    <div className="space-y-5">
      {/* ---------------- KPI row ---------------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total portfolio value"
          value={formatINR(s.totalValue)}
          delta={formatPercent(s.totalPnlPct)}
          deltaLabel="all-time return"
          icon={Layers}
          tone={s.totalPnl >= 0 ? 'up' : 'down'}
          loading={loading}
        />
        <StatCard
          label="Available cash"
          value={formatINR(s.cash)}
          sub={`${allocation.cashPercentage}% of portfolio`}
          icon={Wallet}
          loading={loading}
        />
        <StatCard
          label="Invested amount"
          value={formatINR(s.investedValue)}
          sub={`${s.holdingsCount} holding${s.holdingsCount === 1 ? '' : 's'}`}
          icon={Briefcase}
          loading={loading}
        />
        <StatCard
          label="Total profit / loss"
          value={formatINR(s.totalPnl)}
          delta={formatPercent(s.totalPnlPct)}
          deltaLabel={`realised ${formatINR(s.realizedPnl)}`}
          icon={s.totalPnl >= 0 ? TrendingUp : TrendingDown}
          tone={s.totalPnl >= 0 ? 'up' : 'down'}
          loading={loading}
        />
        <StatCard
          label="Day's profit / loss"
          value={formatINR(s.dayPnl)}
          delta={formatPercent(s.dayPnlPct)}
          deltaLabel="unrealised today"
          icon={Activity}
          tone={s.dayPnl >= 0 ? 'up' : 'down'}
          loading={loading}
        />
      </div>

      {/* ---------------- Chart + allocation ---------------- */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Portfolio value"
            subtitle="Daily valuation snapshots of your virtual account"
            action={
              <div className="flex items-center gap-2">
                <MarketStatus open={overview.marketOpen} className="hidden sm:inline-flex" />
                <Button variant="ghost" size="sm" onClick={() => reload(true)} title="Refresh">
                  <RefreshCw size={14} />
                </Button>
              </div>
            }
          />
          <PortfolioValueChart history={s.valueHistory} referenceValue={s.startingBalance} />
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
            <span>
              Starting balance{' '}
              <span className="font-semibold text-ink tabular">{formatINR(s.startingBalance, { decimals: 0 })}</span>
            </span>
            <span>
              Unrealised P/L{' '}
              <span className={cnPnl(s.unrealizedPnl)}>
                {formatINR(s.unrealizedPnl)} ({formatPercent(s.unrealizedPnlPct)})
              </span>
            </span>
            <span>
              Realised P/L{' '}
              <span className={cnPnl(s.realizedPnl)}>{formatINR(s.realizedPnl)}</span>
            </span>
          </div>
        </Panel>

        <Panel>
          <SectionHeader
            title="Allocation"
            subtitle="Holdings vs idle cash"
            action={
              <Link to="/portfolio" className="text-xs font-semibold text-brand hover:underline">
                Details
              </Link>
            }
          />
          {allocation.slices.length > 0 ? (
            <AllocationPie slices={allocation.slices} height={264} />
          ) : (
            <EmptyState
              icon={PieChartIcon}
              title="No allocation yet"
              description="Buy your first stock to see how your capital is spread."
              className="border-0 p-6"
              action={
                <Button size="sm" onClick={() => navigate('/market')}>
                  Explore the market
                </Button>
              }
            />
          )}
        </Panel>
      </div>

      {/* ---------------- Market overview ---------------- */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-1">
          <SectionHeader
            title="Market overview"
            subtitle="Benchmark indices"
            action={<MarketStatus open={overview.marketOpen} />}
          />

          <div className="space-y-3">
            {overview.indices.map((index) => (
              <div
                key={index.symbol}
                className="rounded-lg border border-line bg-base p-3.5 transition-colors hover:border-brand/40"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">{index.name}</p>
                  <ChangeBadge value={index.changePercent} size="sm" />
                </div>
                <p className="mt-1.5 text-xl font-bold text-ink tabular">
                  {index.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </p>
                <p className="mt-0.5 text-[11px] text-muted tabular">
                  {index.change >= 0 ? '+' : ''}
                  {index.change.toLocaleString('en-IN', { maximumFractionDigits: 2 })} pts today
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-up-soft p-2.5">
              <p className="text-lg font-bold text-up tabular">{overview.breadth.advancers}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Advances
              </p>
            </div>
            <div className="rounded-lg bg-down-soft p-2.5">
              <p className="text-lg font-bold text-down tabular">{overview.breadth.decliners}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Declines
              </p>
            </div>
            <div className="rounded-lg bg-line/60 p-2.5">
              <p className="text-lg font-bold text-muted tabular">{overview.breadth.unchanged}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Unchanged
              </p>
            </div>
          </div>

          <DataSourceNote source={overview.source} className="mt-3" />
        </Panel>

        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Top movers"
            subtitle="Biggest moves across the simulated market today"
            action={
              <Tabs
                size="sm"
                value={moverTab}
                onChange={setMoverTab}
                options={[
                  { value: 'gainers', label: 'Gainers' },
                  { value: 'losers', label: 'Losers' },
                ]}
              />
            }
          />
          <MoverList stocks={movers} />

          <div className="mt-3 rounded-lg border border-line bg-base p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Market breadth
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {overview.breadth.advancers} of {overview.breadth.total} tracked stocks advanced.{' '}
              <Link to="/market" className="font-semibold text-brand hover:underline">
                Open the full market →
              </Link>
            </p>
          </div>
        </Panel>
      </div>

      {/* ---------------- Recent activity ---------------- */}
      <Panel>
        <SectionHeader
          title="Recent transactions"
          subtitle="Your latest virtual buy and sell orders"
          action={
            <div className="flex items-center gap-2">
              <Badge tone="brand" icon={IndianRupee}>
                {data.transactions.length} recent
              </Badge>
              <Link
                to="/transactions"
                className="text-xs font-semibold text-brand hover:underline"
              >
                View all
              </Link>
            </div>
          }
        />

        {data.transactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No trades yet"
            description="Head to the market, pick a stock and place your first virtual order."
            className="border-0"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => navigate('/market')}>
                  <TrendingUp size={14} /> Start trading
                </Button>
                <Button size="sm" variant="secondary" onClick={() => navigate('/learning')}>
                  <GraduationCap size={14} /> Learn first
                </Button>
              </div>
            }
          />
        ) : (
          <TransactionList transactions={data.transactions} compact />
        )}
      </Panel>
    </div>
  );
}

/** Helper so the KPI footnote keeps the green/red convention. */
function cnPnl(value) {
  return `font-semibold tabular ${pnlClass(value)}`;
}
