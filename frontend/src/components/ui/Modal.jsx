import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useEscape } from '../../hooks';
import { cn } from '../../utils/format';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Accessible modal dialog: backdrop click, Escape to close, body scroll lock,
 * fade + slide entrance.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  className = '',
}) {
  useEscape(onClose, open);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Dialog'}
        className={cn(
          'relative z-10 w-full rounded-t-2xl border border-line bg-card shadow-2xl animate-fade-up',
          'max-h-[92vh] overflow-y-auto sm:rounded-2xl',
          SIZES[size] || SIZES.md,
          className
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-card px-5 py-4">
          <div>
            {title && <h2 className="text-base font-bold text-ink sm:text-lg">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-line/70 hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-5">{children}</div>

        {footer && (
          <div className="sticky bottom-0 border-t border-line bg-card px-5 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
