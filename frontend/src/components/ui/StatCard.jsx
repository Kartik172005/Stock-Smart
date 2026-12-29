import { cn } from '../../utils/format';
import { Skeleton } from './States';

/**
 * Dashboard KPI card: label, value, delta and an optional icon.
 * Handles loading and empty states internally.
 */
export default function StatCard({
  label,
  value,
  sub,
  delta,
  deltaLabel,
  icon: Icon,
  tone = 'default',
  loading = false,
  className = '',
}) {
  const toneClass =
    tone === 'up'
      ? 'bg-up-soft text-up'
      : tone === 'down'
        ? 'bg-down-soft text-down'
        : 'bg-brand/12 text-brand';

  return (
    <div
      className={cn(
        'panel group relative overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 sm:p-5',
        className
      )}
    >
      {/* subtle accent */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent opacity-60" />

      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          {label}
        </span>
        {Icon && (
          <span className={cn('rounded-lg p-2 transition-transform group-hover:scale-110', toneClass)}>
            <Icon size={16} aria-hidden="true" />
          </span>
        )}
      </div>

      {loading ? (
        <Skeleton className="mt-3 h-8 w-32" />
      ) : (
        <p className="mt-2 text-2xl font-bold tracking-tight text-ink tabular sm:text-[27px]">
          {value}
        </p>
      )}

      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {delta !== undefined && delta !== null && !loading && (
          <span
            className={cn(
              'text-sm font-semibold tabular',
              Number(delta) > 0 ? 'text-up' : Number(delta) < 0 ? 'text-down' : 'text-muted'
            )}
          >
            {delta}
          </span>
        )}
        {deltaLabel && !loading && <span className="text-xs text-muted">{deltaLabel}</span>}
        {sub && !loading && <span className="text-xs text-muted">{sub}</span>}
      </div>
    </div>
  );
}
