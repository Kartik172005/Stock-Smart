import { useCallback, useState } from 'react';
import { Medal, RefreshCw, Trophy, User } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { leaderboardApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Tabs from '../components/ui/Tabs';
import Button from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/States';
import { cn, formatINR, formatPercent } from '../utils/format';

const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const PODIUM_TONES = ['bg-warning/18 text-warning', 'bg-slate-400/20 text-slate-500', 'bg-orange-500/15 text-orange-600'];

function initials(name = '') {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Leaderboard() {
  useDocumentTitle('Leaderboard');
  const [period, setPeriod] = useState('all');

  const load = useCallback(() => leaderboardApi.list({ period, limit: 50 }), [period]);
  const { data, loading, error, reload } = useAsync(load, [period]);

  if (loading && !data) return <CardSkeleton count={4} />;
  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load the leaderboard" />;
  }

  const entries = data.entries || [];
  const podium = entries.slice(0, 3);
  const you = data.you;

  return (
    <div className="space-y-5">
      <Panel>
        <SectionHeader
          title="Leaderboard"
          subtitle={`Ranked by ${data.rankedBy} — fair for every account`}
          action={
            <div className="flex items-center gap-2">
              <Tabs
                value={period}
                onChange={setPeriod}
                options={PERIODS}
              />
              <Button variant="ghost" size="sm" onClick={() => reload(true)} title="Refresh">
                <RefreshCw size={14} />
              </Button>
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="text-xs text-muted">
            <span className="font-semibold text-ink">{data.totalParticipants}</span> participants ·
            period: <span className="font-semibold text-ink">{data.periodLabel}</span>
          </p>
          <p className="text-[11px] text-muted">
            Every account starts with ₹1,00,000 virtual cash — no deposits or withdrawals exist, so
            percentage return is the only fair measure.
          </p>
        </div>
      </Panel>

      {/* Your position */}
      {you && (
        <div className="grid gap-4 sm:grid-cols-4">
          <Panel className="sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Your rank</p>
            <p className="mt-1 text-3xl font-extrabold text-brand tabular">#{you.rank}</p>
            <p className="mt-1 text-xs text-muted">of {data.totalParticipants} learners</p>
          </Panel>
          <Panel className="sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Your return</p>
            <p
              className={cn(
                'mt-1 text-3xl font-extrabold tabular',
                you.returnPct > 0 ? 'text-up' : you.returnPct < 0 ? 'text-down' : 'text-ink'
              )}
            >
              {formatPercent(you.returnPct)}
            </p>
            <p className="mt-1 text-xs text-muted">{data.periodLabel}</p>
          </Panel>
          <Panel className="sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Portfolio value
            </p>
            <p className="mt-1 text-3xl font-extrabold text-ink tabular">
              {formatINR(you.portfolioValue, { decimals: 0 })}
            </p>
            <p className="mt-1 text-xs text-muted">cash + holdings</p>
          </Panel>
          <Panel className="sm:col-span-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Total P/L</p>
            <p
              className={cn(
                'mt-1 text-3xl font-extrabold tabular',
                you.totalReturn > 0 ? 'text-up' : you.totalReturn < 0 ? 'text-down' : 'text-ink'
              )}
            >
              {formatINR(you.totalReturn, { decimals: 0 })}
            </p>
            <p className="mt-1 text-xs text-muted">since you joined</p>
          </Panel>
        </div>
      )}

      {/* Podium */}
      {podium.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {podium.map((entry, index) => (
            <Panel
              key={entry.userId}
              className={cn(
                'relative text-center',
                entry.isYou && 'border-brand/50 ring-1 ring-brand/30',
                index === 0 && 'sm:-translate-y-1'
              )}
            >
              <span
                className={cn(
                  'mx-auto grid h-12 w-12 place-items-center rounded-full text-lg font-extrabold',
                  PODIUM_TONES[index]
                )}
              >
                {index === 0 ? <Trophy size={22} /> : index + 1}
              </span>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-bold text-ink">
                {entry.name}
                {entry.isYou && <Badge tone="brand">You</Badge>}
              </p>
              <p
                className={cn(
                  'mt-1.5 text-2xl font-extrabold tabular',
                  entry.returnPct > 0 ? 'text-up' : entry.returnPct < 0 ? 'text-down' : 'text-ink'
                )}
              >
                {formatPercent(entry.returnPct)}
              </p>
              <p className="mt-1 text-xs text-muted">
                {formatINR(entry.portfolioValue, { decimals: 0 })} portfolio
              </p>
            </Panel>
          ))}
        </div>
      )}

      {/* Full table */}
      <Panel>
        <SectionHeader
          title="Full ranking"
          subtitle="Sorted by percentage return (highest first)"
          action={<Medal size={16} className="text-muted" />}
        />

        {entries.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No participants yet"
            description="Be the first learner to appear on the board — your ranking updates as soon as you trade."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  {['Rank', 'Learner', 'Return %', 'Portfolio value', 'Total P/L', 'Positions'].map(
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
                {entries.map((entry) => (
                  <tr
                    key={entry.userId}
                    className={cn(
                      'transition-colors',
                      entry.isYou ? 'bg-brand/8' : 'hover:bg-brand/5'
                    )}
                  >
                    <td className="py-3 pr-3">
                      <span
                        className={cn(
                          'grid h-7 w-7 place-items-center rounded-lg text-xs font-bold',
                          entry.rank === 1
                            ? 'bg-warning/20 text-warning'
                            : entry.rank <= 3
                              ? 'bg-line/80 text-ink'
                              : 'text-muted'
                        )}
                      >
                        {entry.rank}
                      </span>
                    </td>

                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand/12 text-[11px] font-bold text-brand">
                          {initials(entry.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-semibold text-ink">
                            <span className="truncate">{entry.name}</span>
                            {entry.isYou && (
                              <User size={12} className="text-brand" aria-hidden="true" />
                            )}
                          </span>
                          <span className="block truncate text-xs text-muted">{entry.email}</span>
                        </span>
                      </div>
                    </td>

                    <td
                      className={cn(
                        'py-3 pr-3 text-right font-bold tabular',
                        entry.returnPct > 0 ? 'text-up' : entry.returnPct < 0 ? 'text-down' : 'text-muted'
                      )}
                    >
                      {formatPercent(entry.returnPct)}
                    </td>
                    <td className="py-3 pr-3 text-right font-semibold text-ink tabular">
                      {formatINR(entry.portfolioValue, { decimals: 0 })}
                    </td>
                    <td
                      className={cn(
                        'py-3 pr-3 text-right tabular',
                        entry.totalReturn > 0 ? 'text-up' : entry.totalReturn < 0 ? 'text-down' : 'text-muted'
                      )}
                    >
                      {formatINR(entry.totalReturn, { decimals: 0 })}
                    </td>
                    <td className="py-3 pr-3 text-right text-muted tabular">
                      {entry.holdingsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
