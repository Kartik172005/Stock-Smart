import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Info,
  Layers,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { riskApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/States';
import { cn, formatINR, formatPercent } from '../utils/format';
import { sectorColor } from '../utils/constants';

const ALERT_TONE = {
  high: { icon: AlertOctagon, className: 'border-down/35 bg-down-soft' },
  medium: { icon: AlertTriangle, className: 'border-warning/40 bg-warning/10' },
  info: { icon: Info, className: 'border-brand/30 bg-brand/8' },
};

/** Circular score gauge drawn with SVG (no chart library needed). */
function ScoreGauge({ score, label }) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const color = score >= 70 ? 'rgb(var(--up))' : score >= 40 ? '#f59e0b' : 'rgb(var(--down))';

  return (
    <div className="relative mx-auto h-44 w-44">
      <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="rgb(var(--border))"
          strokeWidth="14"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference - filled}`}
          style={{ transition: 'stroke-dasharray 700ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-4xl font-extrabold text-ink tabular">{Math.round(score)}</p>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          / 100 score
        </p>
        <p className="mt-1 text-xs font-semibold" style={{ color }}>
          {label}
        </p>
      </div>
    </div>
  );
}

/** 100% stacked allocation bar built from plain divs. */
function AllocationBar({ stocks }) {
  const total = stocks.reduce((sum, stock) => sum + stock.currentValue, 0);
  if (total <= 0) return null;

  return (
    <div className="flex h-7 w-full overflow-hidden rounded-lg border border-line">
      {stocks.map((stock, index) => {
        const pct = (stock.currentValue / total) * 100;
        if (pct <= 0) return null;
        return (
          <div
            key={stock.symbol}
            className="group relative h-full transition-all"
            style={{ width: `${pct}%`, backgroundColor: sectorColor(index) }}
            title={`${stock.symbol}: ${pct.toFixed(1)}%`}
          >
            <span className="absolute inset-0 grid place-items-center text-[10px] font-bold text-white/95 opacity-0 transition-opacity group-hover:opacity-100">
              {pct >= 8 ? `${pct.toFixed(0)}%` : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function RiskAnalysis() {
  useDocumentTitle('Risk Analysis');
  const navigate = useNavigate();

  const load = useCallback(() => riskApi.analysis(), []);
  const { data, loading, error, reload } = useAsync(load, []);

  if (loading && !data) return <CardSkeleton count={4} />;
  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not run risk analysis" />;
  }

  const hasPositions = data.holdingsCount > 0;

  return (
    <div className="space-y-5">
      <Panel className="border-warning/30">
        <div className="flex items-start gap-3">
          <span className="rounded-lg bg-warning/15 p-2 text-warning">
            <Info size={17} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Educational indicators only</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{data.disclaimer}</p>
          </div>
        </div>
      </Panel>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Diversification score"
          value={`${Math.round(data.diversificationScore)} / 100`}
          sub={data.scoreLabel}
          icon={Layers}
          tone={
            data.diversificationScore >= 70
              ? 'up'
              : data.diversificationScore >= 40
                ? 'default'
                : 'down'
          }
        />
        <StatCard
          label="Risk level"
          value={data.riskLevel}
          sub={`${data.holdingsCount} position${data.holdingsCount === 1 ? '' : 's'}`}
          icon={ShieldCheck}
          tone={data.riskLevel === 'Low' ? 'up' : data.riskLevel === 'High' ? 'down' : 'default'}
        />
        <StatCard
          label="Largest holding"
          value={data.largestHolding ? data.largestHolding.symbol : '—'}
          delta={data.largestHolding ? formatPercent(data.largestHoldingWeightPct, { sign: false }) : undefined}
          deltaLabel="of invested capital"
          icon={TrendingUp}
          tone={data.exceedsConcentrationLimit ? 'down' : 'default'}
        />
        <StatCard
          label="Cash allocation"
          value={formatPercent(data.cashPercentage, { sign: false })}
          sub="idle virtual cash"
          icon={CheckCircle2}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Score + concentration */}
        <Panel>
          <SectionHeader title="Diversification score" subtitle="How evenly capital is spread" />
          <ScoreGauge score={data.diversificationScore} label={data.scoreLabel} />

          <div className="mt-4 rounded-lg border border-line bg-base p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Concentration limit
            </p>
            <p className="mt-1 text-lg font-bold text-ink tabular">
              {data.largestHoldingWeightPct}% / {data.concentrationLimitPct}%
            </p>
            <p className="mt-1 text-[11px] text-muted">
              {data.exceedsConcentrationLimit
                ? 'Above the safe beginner threshold — consider trimming.'
                : 'Within the recommended beginner threshold.'}
            </p>
          </div>
        </Panel>

        {/* Alerts */}
        <Panel className="xl:col-span-2">
          <SectionHeader
            title="Risk alerts"
            subtitle="Automatic checks against your current holdings"
            action={
              <Badge tone={data.alerts.length ? 'warning' : 'up'}>
                {data.alerts.length} alert{data.alerts.length === 1 ? '' : 's'}
              </Badge>
            }
          />

          {!hasPositions ? (
            <EmptyState
              icon={ShieldCheck}
              title="No market risk yet"
              description="You have no open positions, so there is nothing to diversify. Start with a small, spread-out portfolio."
              action={
                <Button size="sm" onClick={() => navigate('/market')}>
                  Buy your first stock
                </Button>
              }
              className="border-0"
            />
          ) : data.alerts.length === 0 ? (
            <div className="flex items-start gap-3 rounded-lg border border-up/30 bg-up-soft p-4">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-up" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-ink">Portfolio looks balanced</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  No single stock exceeds 50% of your invested capital and you hold a healthy
                  number of positions. Keep monitoring as prices move.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.alerts.map((alert, index) => {
                const tone = ALERT_TONE[alert.level] || ALERT_TONE.info;
                const Icon = tone.icon;
                return (
                  <li
                    key={`${alert.code}-${index}`}
                    className={cn('rounded-lg border p-4', tone.className)}
                  >
                    <div className="flex items-start gap-3">
                      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold text-ink">{alert.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{alert.message}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* Allocation detail */}
      <Panel>
        <SectionHeader
          title="Stock allocation"
          subtitle="Share of total portfolio value per position"
          action={
            <Button variant="ghost" size="sm" onClick={() => reload(true)} title="Recompute">
              <RefreshCw size={14} />
            </Button>
          }
        />

        {!hasPositions ? (
          <p className="py-6 text-center text-sm text-muted">No allocations to display yet.</p>
        ) : (
          <>
            <AllocationBar stocks={data.stocks} />

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    {['Stock', 'Sector', 'Invested', 'Value', 'Weight', 'Return', 'Status'].map(
                      (head, index) => (
                        <th
                          key={`${head}-${index}`}
                          className={cn(
                            'py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-muted',
                            index >= 2 && 'text-right'
                          )}
                        >
                          {head}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.stocks.map((stock, index) => (
                    <tr key={stock.symbol} className="transition-colors hover:bg-brand/6">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3 w-3 shrink-0 rounded-sm"
                            style={{ backgroundColor: sectorColor(index) }}
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => navigate(`/market/${stock.symbol}`)}
                            className="font-bold text-ink hover:text-brand"
                          >
                            {stock.symbol}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">{stock.sector}</td>
                      <td className="py-3 pr-3 text-right text-muted tabular">
                        {formatINR(stock.invested)}
                      </td>
                      <td className="py-3 pr-3 text-right font-semibold text-ink tabular">
                        {formatINR(stock.currentValue)}
                      </td>
                      <td className="py-3 pr-3 text-right text-ink tabular">
                        {formatPercent(stock.weightOfPortfolioPct, { sign: false })}
                        <span className="mt-0.5 block text-[10px] text-muted">
                          {formatPercent(stock.weightOfInvestedPct, { sign: false })} of invested
                        </span>
                      </td>
                      <td
                        className={cn(
                          'py-3 pr-3 text-right font-semibold tabular',
                          stock.returnPct > 0 ? 'text-up' : stock.returnPct < 0 ? 'text-down' : 'text-muted'
                        )}
                      >
                        {formatPercent(stock.returnPct)}
                      </td>
                      <td className="py-3 pr-3 text-right">
                        <Badge tone={stock.isConcentrated ? 'danger' : 'up'}>
                          {stock.isConcentrated ? 'Concentrated' : 'Healthy'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>

      {/* Sector exposure */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel>
          <SectionHeader title="Sector exposure" subtitle="Where your capital actually sits" />
          {data.sectorAllocation.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No sector data yet.</p>
          ) : (
            <ul className="space-y-3">
              {data.sectorAllocation.map((sector, index) => (
                <li key={sector.sector}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{sector.sector}</span>
                    <span className="text-muted tabular">
                      {formatINR(sector.value)} · {formatPercent(sector.percentage, { sign: false })}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${sector.percentage}%`,
                        backgroundColor: sectorColor(index),
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <SectionHeader
            title="What this means"
            subtitle="Beginner-friendly explanations"
            action={<BookOpen size={16} className="text-muted" />}
          />
          <ul className="space-y-3">
            {data.explanations.map((text, index) => (
              <li key={index} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
