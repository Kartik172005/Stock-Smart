import { cn } from '../../utils/format';

/** Label + control + inline error message. */
export function Field({ label, hint, error, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-down" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className = '', invalid = false, ...rest }) {
  return (
    <input
      className={cn('field', invalid && 'border-down focus:border-down focus:ring-down/25', className)}
      {...rest}
    />
  );
}

export function Select({ className = '', children, ...rest }) {
  return (
    <select className={cn('field appearance-none pr-8', className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...rest }) {
  return <textarea className={cn('field min-h-[100px]', className)} {...rest} />;
}

export default Field;
