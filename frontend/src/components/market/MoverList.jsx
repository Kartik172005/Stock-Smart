import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ChangeBadge } from '../ui/Badge';
import { formatINR } from '../../utils/format';

/**
 * Compact price row used for top gainers / top losers / watchlist previews.
 */
export default function MoverList({ stocks = [], emptyText = 'No stocks to show yet.' }) {
  const navigate = useNavigate();

  if (stocks.length === 0) {
    return <p className="py-6 text-center text-sm text-muted">{emptyText}</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {stocks.map((stock) => (
        <li key={stock.symbol}>
          <button
            type="button"
            onClick={() => navigate(`/market/${stock.symbol}`)}
            className="group flex w-full items-center gap-3 px-1 py-3 text-left transition-colors hover:bg-brand/6"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-[11px] font-bold text-brand">
              {stock.symbol.slice(0, 2)}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">
                {stock.symbol}
              </span>
              <span className="block truncate text-xs text-muted">{stock.name}</span>
            </span>

            <span className="text-right">
              <span className="block text-sm font-bold text-ink tabular">
                {formatINR(stock.price)}
              </span>
              <span className="mt-0.5 block">
                <ChangeBadge value={stock.changePercent} size="sm" />
              </span>
            </span>

            <ArrowRight
              size={14}
              className="shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100"
              aria-hidden="true"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
