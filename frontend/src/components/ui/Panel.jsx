import { cn } from '../../utils/format';

/** Surface container used across every page. */
export function Panel({ children, className = '', padded = true, ...rest }) {
  return (
    <div className={cn('panel', padded && 'p-4 sm:p-5', className)} {...rest}>
      {children}
    </div>
  );
}

/** Card that responds to hover - used in grids of clickable items. */
export function InteractivePanel({ children, className = '', ...rest }) {
  return (
    <div className={cn('panel panel-hover cursor-pointer', className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={cn('mb-4 flex items-start justify-between gap-3', className)}>
      <div>
        <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Divider({ className = '' }) {
  return <hr className={cn('my-4 border-line', className)} />;
}

export default Panel;
