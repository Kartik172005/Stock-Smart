import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, SlidersHorizontal, Star } from 'lucide-react';
import { useAsync, useDebounce, useDocumentTitle } from '../hooks';
import { stockApi, watchlistApi } from '../services/endpoints';
import { Panel } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Field, { Input, Select } from '../components/ui/Field';
import { ChangeBadge } from '../components/ui/Badge';
import { ErrorState, EmptyState, TableSkeleton } from '../components/ui/States';
import TradeModal from '../components/trade/TradeModal';
import { DataSourceNote, MarketStatus } from '../layout/Topbar';
import { formatINR, formatMarketCap, cn } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const SORT_OPTIONS = [
  { value: 'symbol', label: 'Symbol A–Z' },
  { value: 'gainers', label: 'Top gainers' },
  { value: 'losers', label: 'Top losers' },
  { value: 'priceHigh', label: 'Price: high to low' },
  { value: 'priceLow', label: 'Price: low to high' },
];

export default function Market() {
  useDocumentTitle('Stock Market');
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('');
  const [sort, setSort] = useState('symbol');
  const [trade, setTrade] = useState(null); // { symbol, mode }

  const debouncedQuery = useDebounce(query, 250);

  const load = useCallback(async () => {
    const [stocks, watchlist] = await Promise.all([stockApi.list(), watchlistApi.list()]);
    return { ...stocks, watchlist: watchlist.symbols || [] };
  }, []);

  const { data, loading, error, reload, setData } = useAsync(load, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = debouncedQuery.trim().toLowerCase();
    let rows = data.stocks.filter((stock) => {
      const matchesTerm =
        !term ||
        stock.symbol.toLowerCase().includes(term) ||
        stock.name.toLowerCase().includes(term);
      const matchesSector = !sector || stock.sector === sector;
      return matchesTerm && matchesSector;
    });

    const sorters = {
      symbol: (a, b) => a.symbol.localeCompare(b.symbol),
      gainers: (a, b) => b.changePercent - a.changePercent,
      losers: (a, b) => a.changePercent - b.changePercent,
      priceHigh: (a, b) => b.price - a.price,
      priceLow: (a, b) => a.price - b.price,
    };
    rows = [...rows].sort(sorters[sort] || sorters.symbol);
    return rows;
  }, [data, debouncedQuery, sector, sort]);

  async function toggleWatchlist(symbol) {
    const isWatched = data?.watchlist?.includes(symbol);
    try {
      const result = isWatched
        ? await watchlistApi.remove(symbol)
        : await watchlistApi.add(symbol);

      setData((prev) =>
        prev ? { ...prev, watchlist: result.symbols || [] } : prev
      );
      toast.success(
        isWatched ? `${symbol} removed from watchlist` : `${symbol} added to watchlist`
      );
    } catch (err) {
      toast.error(err.message);
    }
  }

  function onExecuted() {
    refreshProfile();
    reload(true);
  }

  if (loading && !data) return <TableSkeleton rows={7} cols={6} />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} title="Could not load the market" />;

  const watched = data?.watchlist || [];

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Panel>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <Field label="Search stocks" className="flex-1">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by symbol or company name…"
                className="pl-9"
              />
            </div>
          </Field>

          <Field label="Sector" className="lg:w-56">
            <Select value={sector} onChange={(event) => setSector(event.target.value)}>
              <option value="">All sectors</option>
              {(data?.sectors || []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Sort by" className="lg:w-52">
            <Select value={sort} onChange={(event) => setSort(event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>

          <Button variant="secondary" onClick={() => reload()} className="lg:mb-0">
            <SlidersHorizontal size={15} /> Refresh
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="text-xs text-muted">
            Showing <span className="font-semibold text-ink">{filtered.length}</span> of{' '}
            {data?.total ?? 0} stocks
          </p>
          <div className="flex items-center gap-3">
            <MarketStatus open={data?.marketOpen} />
            <DataSourceNote source={data?.source} />
          </div>
        </div>
      </Panel>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No stocks match your filters"
          description="Try a different search term or clear the sector filter."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setSector('');
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <Panel className="hidden overflow-hidden p-0 md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-base/60 text-left">
                    {['Stock', 'Price', 'Change', 'Day range', 'Market cap', 'P/E', ''].map(
                      (head, index) => (
                        <th
                          key={`${head}-${index}`}
                          className={cn(
                            'px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted',
                            index >= 1 && index <= 5 && 'text-right',
                            index === 6 && 'text-right'
                          )}
                        >
                          {head}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((stock) => {
                    const isWatched = watched.includes(stock.symbol);
                    const dayRangeSpan = Math.max(stock.dayHigh - stock.dayLow, 0.01);
                    const position = Math.min(
                      Math.max(((stock.price - stock.dayLow) / dayRangeSpan) * 100, 0),
                      100
                    );

                    return (
                      <tr
                        key={stock.symbol}
                        onClick={() => navigate(`/market/${stock.symbol}`)}
                        className="cursor-pointer transition-colors hover:bg-brand/6"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleWatchlist(stock.symbol);
                              }}
                              aria-label={
                                isWatched
                                  ? `Remove ${stock.symbol} from watchlist`
                                  : `Add ${stock.symbol} to watchlist`
                              }
                              className={cn(
                                'rounded-md p-1.5 transition-colors',
                                isWatched
                                  ? 'text-warning'
                                  : 'text-muted hover:bg-line/70 hover:text-warning'
                              )}
                            >
                              <Star
                                size={15}
                                fill={isWatched ? 'currentColor' : 'none'}
                                aria-hidden="true"
                              />
                            </button>
                            <span className="min-w-0">
                              <span className="block font-bold text-ink">{stock.symbol}</span>
                              <span className="block truncate text-xs text-muted">
                                {stock.name} · {stock.sector}
                              </span>
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right font-semibold text-ink tabular">
                          {formatINR(stock.price)}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <ChangeBadge value={stock.changePercent} size="sm" />
                          <span
                            className={cn(
                              'mt-1 block text-[11px] tabular',
                              stock.change >= 0 ? 'text-up' : 'text-down'
                            )}
                          >
                            {stock.change >= 0 ? '+' : ''}
                            {formatINR(stock.change)}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="mx-auto w-28">
                            <div className="relative h-1.5 rounded-full bg-line">
                              <span
                                className="absolute top-1/2 h-3 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand"
                                style={{ left: `${position}%` }}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="mt-1 flex justify-between text-[10px] text-muted tabular">
                              <span>{formatINR(stock.dayLow, { decimals: 0 })}</span>
                              <span>{formatINR(stock.dayHigh, { decimals: 0 })}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right text-ink tabular">
                          {formatMarketCap(stock.marketCapCr)}
                        </td>
                        <td className="px-4 py-3 text-right text-ink tabular">
                          {stock.peRatio > 0 ? stock.peRatio.toFixed(1) : '—'}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div
                            className="flex items-center justify-end gap-2"
                            onClick={(event) => event.stopPropagation()}
                          >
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
                            >
                              <ArrowRight size={14} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Mobile cards */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((stock) => {
              const isWatched = watched.includes(stock.symbol);
              return (
                <Panel
                  key={stock.symbol}
                  className="p-4"
                  onClick={() => navigate(`/market/${stock.symbol}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') navigate(`/market/${stock.symbol}`);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-ink">{stock.symbol}</p>
                      <p className="truncate text-xs text-muted">{stock.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-ink tabular">{formatINR(stock.price)}</p>
                      <ChangeBadge value={stock.changePercent} size="sm" />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted">
                      MCap {formatMarketCap(stock.marketCapCr)}
                    </span>
                    <div className="flex gap-2" onClick={(event) => event.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleWatchlist(stock.symbol)}
                        aria-label="Toggle watchlist"
                      >
                        <Star
                          size={15}
                          fill={isWatched ? 'currentColor' : 'none'}
                          className={isWatched ? 'text-warning' : ''}
                        />
                      </Button>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => setTrade({ symbol: stock.symbol, mode: 'BUY' })}
                      >
                        Buy
                      </Button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        </>
      )}

      {trade && (
        <TradeModal
          open={Boolean(trade)}
          symbol={trade.symbol}
          initialMode={trade.mode}
          onClose={() => setTrade(null)}
          onExecuted={onExecuted}
        />
      )}
    </div>
  );
}
