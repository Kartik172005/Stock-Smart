import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Info,
  Menu,
  Moon,
  Search,
  Sun,
  TrendingUp,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDebounce } from '../hooks';
import { stockApi } from '../services/endpoints';
import { cn } from '../utils/format';

/**
 * Top application bar: navigation trigger, global stock search, market status,
 * data-source disclosure and the dark/light toggle.
 */
export default function Topbar({ onMenuClick, title, subtitle }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [universe, setUniverse] = useState([]);
  const debounced = useDebounce(query, 200);
  const boxRef = useRef(null);

  // Load the tradable universe once for instant client-side search.
  useEffect(() => {
    let cancelled = false;
    stockApi
      .list()
      .then((data) => {
        if (!cancelled) setUniverse(data.stocks || []);
      })
      .catch(() => {
        /* search stays disabled if the API is unreachable */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Close the results panel on outside click.
  useEffect(() => {
    const onClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const results = useMemo(() => {
    const term = debounced.trim().toLowerCase();
    if (!term) return [];
    return universe
      .filter(
        (s) =>
          s.symbol.toLowerCase().includes(term) || s.name.toLowerCase().includes(term)
      )
      .slice(0, 6);
  }, [debounced, universe]);

  const go = (symbol) => {
    setOpen(false);
    setQuery('');
    navigate(`/market/${symbol}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-base/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-muted transition-colors hover:bg-line/70 hover:text-ink lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="hidden min-w-0 sm:block">
          <h1 className="truncate text-base font-bold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>

        {/* Global stock search */}
        <div ref={boxRef} className="relative ml-auto w-full max-w-xs sm:max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search stocks…"
            aria-label="Search stocks"
            className="field pl-9 pr-3"
          />

          {open && query.trim() && (
            <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-xl border border-line bg-card shadow-card animate-fade-up">
              {results.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted">No stocks match “{query}”.</p>
              ) : (
                results.map((stock) => (
                  <button
                    key={stock.symbol}
                    type="button"
                    onClick={() => go(stock.symbol)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-brand/8"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {stock.symbol}
                      </span>
                      <span className="block truncate text-xs text-muted">{stock.name}</span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 text-sm font-semibold tabular',
                        stock.changePercent > 0
                          ? 'text-up'
                          : stock.changePercent < 0
                            ? 'text-down'
                            : 'text-muted'
                      )}
                    >
                      ₹{stock.price.toLocaleString('en-IN')}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Market status + data source */}
        <div className="hidden items-center gap-2 xl:flex">
          <span
            className={cn(
              'chip',
              'bg-brand/10 text-brand'
            )}
            title="All prices are generated by the built-in simulator unless a market data API key is configured"
          >
            <Info size={12} aria-hidden="true" />
            Simulated data
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-line/70 hover:text-ink"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          aria-label="Open profile"
          className="hidden rounded-lg p-2 text-muted transition-colors hover:bg-line/70 hover:text-ink lg:hidden sm:block"
        >
          <UserCircle2 size={18} />
        </button>

        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-sm font-bold text-brand lg:hidden">
          {(user?.name || '?').slice(0, 1).toUpperCase()}
        </span>
      </div>
    </header>
  );
}

/** Compact market-open indicator reused on market pages. */
export function MarketStatus({ open, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-semibold',
        open ? 'text-up' : 'text-muted',
        className
      )}
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full', open ? 'bg-up animate-pulse' : 'bg-muted')}
        aria-hidden="true"
      />
      {open ? 'Market open' : 'Market closed'}
    </span>
  );
}

export function DataSourceNote({ source = 'simulated', className = '' }) {
  const live = source === 'live';
  return (
    <p
      className={cn(
        'flex items-center gap-1.5 text-[11px] font-medium',
        live ? 'text-up' : 'text-muted',
        className
      )}
    >
      <TrendingUp size={12} aria-hidden="true" />
      {live ? 'Live market data' : 'Simulated market data — not real-time prices'}
    </p>
  );
}
