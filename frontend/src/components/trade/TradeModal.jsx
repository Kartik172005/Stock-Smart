import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDownLeft, ArrowUpRight, Info, Wallet } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Field, { Input } from '../ui/Field';
import { Spinner } from '../ui/States';
import { ChangeBadge } from '../ui/Badge';
import { portfolioApi, stockApi, tradingApi } from '../../services/endpoints';
import { formatINR, formatShares } from '../../utils/format';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `order-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Virtual order ticket for BUY and SELL.
 * All balance / holding validation is mirrored by the backend - this form only
 * gives immediate feedback before the request is sent.
 */
export default function TradeModal({ open, onClose, symbol, initialMode = 'BUY', onExecuted }) {
  const [mode, setMode] = useState(initialMode);
  const [quantity, setQuantity] = useState('1');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [context, setContext] = useState(null); // { quote, cash, holding, startingBalance }

  const load = useCallback(async () => {
    if (!open || !symbol) return;
    setLoading(true);
    setError('');
    try {
      const [stock, summary] = await Promise.all([stockApi.detail(symbol), portfolioApi.summary()]);
      const holding = summary.holdings.find((h) => h.symbol === symbol) || null;
      setContext({
        quote: stock.quote,
        stock: stock.stock,
        cash: summary.cash,
        startingBalance: summary.startingBalance,
        holding,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [open, symbol]);

  useEffect(() => {
    setMode(initialMode);
    setQuantity('1');
    setFieldError('');
    load();
  }, [open, symbol, initialMode, load]);

  const quote = context?.quote;
  const holding = context?.holding;
  const cash = context?.cash ?? 0;
  const owned = holding?.quantity ?? 0;
  const price = quote?.price ?? 0;

  const qty = Math.max(0, Math.floor(Number(quantity) || 0));
  const gross = Math.round(price * qty * 100) / 100;
  const remainingCash = Math.round((cash - gross) * 100) / 100;
  const estimatedPnl =
    mode === 'SELL' && holding ? Math.round((price - holding.averagePrice) * qty * 100) / 100 : 0;

  const maxBuy = price > 0 ? Math.floor(cash / price) : 0;
  const maxSell = owned;

  const canSubmit = useMemo(() => {
    if (!context || submitting || price <= 0) return false;
    if (!Number.isInteger(qty) || qty < 1) return false;
    if (mode === 'BUY') return qty <= maxBuy;
    return qty <= maxSell;
  }, [context, submitting, price, qty, mode, maxBuy, maxSell]);

  function applyFraction(fraction) {
    const base = mode === 'BUY' ? maxBuy : maxSell;
    const next = Math.max(1, Math.floor(base * fraction));
    setQuantity(String(next));
    setFieldError('');
  }

  function validateLocally() {
    if (!Number.isInteger(qty) || qty < 1) {
      setFieldError('Enter a whole number of shares (minimum 1).');
      return false;
    }
    if (mode === 'BUY' && gross > cash) {
      setFieldError(`Insufficient balance — this order needs ${formatINR(gross)}.`);
      return false;
    }
    if (mode === 'SELL' && qty > owned) {
      setFieldError(`You only own ${formatShares(owned)} share(s) of ${symbol}.`);
      return false;
    }
    setFieldError('');
    return true;
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!validateLocally()) return;

    setSubmitting(true);
    try {
      const payload = {
        symbol,
        quantity: qty,
        idempotencyKey: makeIdempotencyKey(),
      };

      const result = mode === 'BUY' ? await tradingApi.buy(payload) : await tradingApi.sell(payload);

      const message =
        mode === 'BUY'
          ? `Bought ${formatShares(qty)} ${symbol} for ${formatINR(result.transaction.totalAmount)}`
          : `Sold ${formatShares(qty)} ${symbol} · realised ${formatINR(result.transaction.realizedPnl)}`;

      toast.success(message);
      onExecuted?.(result);
      onClose();
    } catch (err) {
      setError(err.message);
      setFieldError(err.details?.quantity || '');
    } finally {
      setSubmitting(false);
    }
  }

  const isBuy = mode === 'BUY';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${isBuy ? 'Buy' : 'Sell'} ${symbol || ''}`}
      subtitle={quote ? `${quote.name} · ${quote.exchange}` : 'Virtual order ticket'}
      size="sm"
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
          <Spinner /> Loading order ticket…
        </div>
      ) : error && !quote ? (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-down">{error}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={load}>
            Try again
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {/* Mode switch */}
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-line bg-base p-1">
            {['BUY', 'SELL'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setMode(option);
                  setQuantity('1');
                  setFieldError('');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-sm font-bold transition-all ${
                  mode === option
                    ? option === 'BUY'
                      ? 'bg-up text-white shadow-sm'
                      : 'bg-down text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {option === 'BUY' ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}
                {option}
              </button>
            ))}
          </div>

          {/* Quote summary */}
          <div className="rounded-lg border border-line bg-base p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Current price
              </span>
              <ChangeBadge value={quote?.changePercent} size="sm" />
            </div>
            <p className="mt-1 text-2xl font-bold text-ink tabular">{formatINR(price)}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <span>
                Market {quote?.marketOpen ? 'open' : 'closed'} · {quote?.sourceLabel}
              </span>
              <span className="tabular">Day H {formatINR(quote?.dayHigh)} · L {formatINR(quote?.dayLow)}</span>
            </div>
          </div>

          {/* Quantity */}
          <Field
            label="Quantity (shares)"
            error={fieldError}
            hint={
              isBuy
                ? `Max affordable: ${formatShares(maxBuy)} share(s) with ${formatINR(cash)} cash`
                : `You own ${formatShares(owned)} share(s)`
            }
          >
            <Input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setFieldError('');
              }}
              invalid={Boolean(fieldError)}
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            {[0.25, 0.5, 1].map((fraction) => (
              <button
                key={fraction}
                type="button"
                onClick={() => applyFraction(fraction)}
                className="rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-brand/50 hover:text-brand"
              >
                {fraction === 1 ? 'MAX' : `${fraction * 100}%`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setQuantity('1');
                setFieldError('');
              }}
              className="rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-brand/50 hover:text-brand"
            >
              Reset
            </button>
          </div>

          {/* Order summary */}
          <div className="space-y-2 rounded-lg border border-line bg-base p-3.5 text-sm">
            <Row
              label={isBuy ? 'Order cost' : 'Estimated proceeds'}
              value={formatINR(gross)}
              strong
            />
            {isBuy ? (
              <Row label="Balance after order" value={formatINR(remainingCash)} />
            ) : (
              <>
                <Row
                  label="Average purchase price"
                  value={formatINR(holding?.averagePrice ?? 0)}
                />
                <Row
                  label="Estimated realised P/L"
                  value={formatINR(estimatedPnl)}
                  tone={estimatedPnl > 0 ? 'up' : estimatedPnl < 0 ? 'down' : 'muted'}
                />
              </>
            )}
            <Row label="Order type" value="Market (simulated fill)" />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-down/30 bg-down-soft px-3.5 py-2.5 text-sm font-medium text-down"
            >
              {error}
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-brand/8 p-3 text-[11px] leading-relaxed text-muted">
            <Info size={14} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
            This is a paper trade. No real money, brokerage or exchange order is involved.
          </div>

          <div className="flex gap-2.5">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              loading={submitting}
              disabled={!canSubmit}
              variant={isBuy ? 'success' : 'danger'}
            >
              {!submitting && (
                <>
                  <Wallet size={15} />
                  {isBuy ? 'Buy' : 'Sell'} {symbol}
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function Row({ label, value, strong = false, tone }) {
  const toneClass =
    tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : tone === 'muted' ? 'text-muted' : '';

  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span
        className={`${strong ? 'font-bold text-ink' : 'font-semibold text-ink'} tabular ${toneClass}`}
      >
        {value}
      </span>
    </div>
  );
}
