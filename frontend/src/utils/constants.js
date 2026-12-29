/** Shared UI constants for StockSmart. */

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'StockSmart';

export const INITIAL_BALANCE = 100000;

export const STOCK_RANGES = [
  { value: '1D', label: '1D' },
  { value: '1W', label: '1W' },
  { value: '1M', label: '1M' },
  { value: '6M', label: '6M' },
  { value: '1Y', label: '1Y' },
  { value: '5Y', label: '5Y' },
];

export const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
      { to: '/market', label: 'Stock Market', icon: 'TrendingUp' },
      { to: '/watchlist', label: 'Watchlist', icon: 'Star' },
    ],
  },
  {
    label: 'My Account',
    items: [
      { to: '/portfolio', label: 'Portfolio', icon: 'Briefcase' },
      { to: '/transactions', label: 'Transactions', icon: 'ArrowLeftRight' },
      { to: '/risk', label: 'Risk Analysis', icon: 'ShieldAlert' },
    ],
  },
  {
    label: 'Learn & Compete',
    items: [
      { to: '/learning', label: 'Learning Center', icon: 'GraduationCap' },
      { to: '/leaderboard', label: 'Leaderboard', icon: 'Trophy' },
    ],
  },
];

export const BADGE_STYLES = {
  up: 'bg-up-soft text-up',
  down: 'bg-down-soft text-down',
  neutral: 'bg-line/80 text-muted',
  brand: 'bg-brand/12 text-brand',
  warning: 'bg-warning/15 text-warning',
};

export const SECTOR_COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#a855f7',
  '#ef4444',
  '#06b6d4',
  '#84cc16',
  '#ec4899',
  '#f97316',
  '#64748b',
];

/** Deterministic colour for a stock symbol (stable across renders). */
export function sectorColor(index) {
  return SECTOR_COLORS[Math.abs(index) % SECTOR_COLORS.length];
}
