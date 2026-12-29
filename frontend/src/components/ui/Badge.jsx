import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn, formatPercent } from '../../utils/format';

const TONES = {
  up: 'bg-up-soft text-up',
  down: 'bg-down-soft text-down',
  neutral: 'bg-line/70 text-muted',
  brand: 'bg-brand/12 text-brand',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-down-soft text-down',
};

/** Small status pill. */
export function Badge({ children, tone = 'neutral', className = '', icon: Icon }) {
  return (
    <span className={cn('chip', TONES[tone] || TONES.neutral, className)}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

/**
 * Green/red percentage chip with an arrow - the standard market change
 * indicator used everywhere in StockSmart.
 */
export function ChangeBadge({ value, className = '', size = 'md', showArrow = true }) {
  const num = Number(value);
  const tone = num > 0 ? 'up' : num < 0 ? 'down' : 'neutral';
  const Icon = num > 0 ? ArrowUpRight : num < 0 ? ArrowDownRight : Minus;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md font-semibold tabular',
        TONES[tone],
        size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-sm',
        className
      )}
      title={num > 0 ? 'Profit' : num < 0 ? 'Loss' : 'No change'}
    >
      {showArrow && <Icon size={size === 'sm' ? 12 : 14} aria-hidden="true" />}
      {formatPercent(num)}
    </span>
  );
}

/** Profit/loss amount with sign-aware colour. */
export function PnlText({ value, className = '', prefix = true, bold = true }) {
  const num = Number(value) || 0;
  const text = `${num > 0 ? '+' : num < 0 ? '−' : ''}${prefix ? '₹' : ''}${Math.abs(num).toLocaleString(
    'en-IN',
    { maximumFractionDigits: 2 }
  )}`;

  return (
    <span
      className={cn(
        'tabular',
        bold && 'font-semibold',
        num > 0 ? 'text-up' : num < 0 ? 'text-down' : 'text-muted',
        className
      )}
    >
      {text}
    </span>
  );
}

export default Badge;
