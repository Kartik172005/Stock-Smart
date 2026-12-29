import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/format';
import Button from './Button';

/** Full-page spinner used while auth boots. */
export function PageLoader({ label = 'Loading…', className = '' }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-20', className)}>
      <Loader2 size={28} className="animate-spin text-brand" aria-hidden="true" />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

/** Inline spinner for buttons and small regions. */
export function Spinner({ size = 18, className = '' }) {
  return <Loader2 size={size} className={cn('animate-spin', className)} aria-hidden="true" />;
}

export function Skeleton({ className = '' }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

/** Skeleton grid for the dashboard / market tables. */
export function CardSkeleton({ count = 6, className = '' }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="panel p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-32" />
          <Skeleton className="mt-3 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-line px-4 py-3">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-3.5">
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton
                key={c}
                className={cn('h-4', c === 0 ? 'w-28' : c === cols - 1 ? 'ml-auto w-20' : 'w-16')}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Friendly empty state with an optional call to action. */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={cn(
        'panel flex flex-col items-center justify-center gap-2 px-6 py-12 text-center',
        className
      )}
    >
      <span className="rounded-full bg-line/70 p-3 text-muted">
        <Icon size={22} aria-hidden="true" />
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** Error state with retry. */
export function ErrorState({ error, onRetry, title = 'Could not load data', className = '' }) {
  return (
    <div
      className={cn(
        'panel flex flex-col items-center justify-center gap-2 border-down/30 px-6 py-12 text-center',
        className
      )}
    >
      <span className="rounded-full bg-down-soft p-3 text-down">
        <AlertTriangle size={22} aria-hidden="true" />
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="max-w-md text-sm text-muted">{error}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </Button>
      )}
    </div>
  );
}

export default PageLoader;
