import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, RefreshCw, Search, Star, TrendingUp } from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { stockApi, watchlistApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { ChangeBadge } from '../components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/States';
import TradeModal from '../components/trade/TradeModal';
import { DataSourceNote } from '../layout/Topbar';
import { formatINR, formatMarketCap, cn } from '../utils/format';

export default function Watchlist() {
  useDocumentTitle('Watchlist');
  const navigate = useNavigate();
  const [trade, setTrade] = useState(null);

  const load = useCallback(async () => {
    const [watchlist, stocks] = await Promise.all([watchlistApi.list(), stockApi.list()]);
    return { watchlist, universe: stocks.stocks };
  }, []);

  const { data, loading, error, reload } = useAsync(load, []);

  async function removeSymbol(symbol) {
    try {
      await watchlistApi.remove(symbol);
      toast.success(`${symbol} removed from watchlist`);
      reload(true);
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading && !data) return <TableSkeleton rows={5} cols={5} />;
  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load your watchlist" />;
  }

  const rows = data.watchlist.stocks || [];
  const available = (data.universe || []).filter(
    (stock) => !(data.watchlist.symbols || []).includes(stock.symbol)
  );

  return (
    <div className="space-y-5">
      <Panel>
        <SectionHeader
          title="Your watchlist"
          subtitle="Stocks you are tracking for later"
          action={
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => reload()} title="Refresh prices">
                <RefreshCw size={14} />
              </Button>
            </div>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="text-xs text-muted">
            <span className="font-semibold text-ink">{rows.length}</span> tracked stock
            {rows.length === 1 ? '' : 's'}
          </p>
          <DataSourceNote source={data.watchlist.source} />
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Star}
            title="Your watchlist is empty"
            description="Star stocks from the market page to keep an eye on their prices here."
            action={
              <Button size="sm" onClick={() => navigate('/market')}>
                <TrendingUp size={14} /> Browse stocks
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  {['Stock', 'Price', 'Change', 'Day range', 'Market cap', ''].map((head, index) => (
                    <th
                      key={`${head}-${index}`}
                      className={cn(
                        'py-2.5 pr-3 text-[11px] font-bold uppercase tracking-wider text-muted',
                        index > 0 && 'text-right'
                      )}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((stock) => (
                  <tr key={stock.symbol} className="transition-colors hover:bg-brand/6">
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/market/${stock.symbol}`)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-warning/12 text-warning">
                          <Star size={15} fill="currentColor" aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block font-bold text-ink hover:text-brand">
                            {stock.symbol}
                          </span>
                          <span className="block truncate text-xs text-muted">{stock.name}</span>
                        </span>
                      </button>
                    </td>

                    <td className="py-3 pr-3 text-right font-semibold text-ink tabular">
                      {formatINR(stock.price)}
                    </td>
                    <td className="py-3 pr-3 text-right">
                      <ChangeBadge value={stock.changePercent} size="sm" />
                    </td>
                    <td className="py-3 pr-3 text-right text-xs text-muted tabular">
                      {formatINR(stock.dayLow, { decimals: 0 })} – {formatINR(stock.dayHigh, { decimals: 0 })}
                    </td>
                    <td className="py-3 pr-3 text-right text-ink tabular">
                      {formatMarketCap(stock.marketCapCr)}
                    </td>

                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => setTrade({ symbol: stock.symbol, mode: 'BUY' })}
                        >
                          Buy
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate(`/market/${stock.symbol}`)}
                          aria-label={`Open ${stock.symbol}`}
                        >
                          <ArrowRight size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeSymbol(stock.symbol)}
                          aria-label={`Remove ${stock.symbol}`}
                        >
                          ✕
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {available.length > 0 && (
        <Panel>
          <SectionHeader
            title="Add more stocks"
            subtitle="Tap a stock to add it to your watchlist"
          />
          <div className="flex flex-wrap gap-2">
            {available.slice(0, 12).map((stock) => (
              <AddChip
                key={stock.symbol}
                symbol={stock.symbol}
                name={stock.name}
                onAdd={async () => {
                  try {
                    await watchlistApi.add(stock.symbol);
                    toast.success(`${stock.symbol} added to watchlist`);
                    reload(true);
                  } catch (err) {
                    toast.error(err.message);
                  }
                }}
              />
            ))}
          </div>
        </Panel>
      )}

      {trade && (
        <TradeModal
          open
          symbol={trade.symbol}
          initialMode={trade.mode}
          onClose={() => setTrade(null)}
          onExecuted={() => reload(true)}
        />
      )}
    </div>
  );
}

function AddChip({ symbol, name, onAdd }) {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onAdd();
        } finally {
          setBusy(false);
        }
      }}
      className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-left transition-all hover:border-brand/50 hover:bg-brand/6 disabled:opacity-60"
    >
      <span className="text-sm font-bold text-ink">{symbol}</span>
      <span className="max-w-[140px] truncate text-xs text-muted">{name}</span>
      <span className="text-brand">+</span>
    </button>
  );
}
