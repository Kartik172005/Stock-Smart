import { cn } from '../../utils/format';

/** Segmented control used for range pickers, tabs and period switchers. */
export default function Tabs({ options, value, onChange, className = '', size = 'md' }) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border border-line bg-base p-1',
        className
      )}
      role="tablist"
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-md font-semibold transition-all duration-150',
              size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs',
              isActive
                ? 'bg-card text-ink shadow-sm ring-1 ring-line'
                : 'text-muted hover:text-ink'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
