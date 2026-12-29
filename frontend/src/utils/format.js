/** Currency / number / date formatting helpers (INR, Indian digit grouping). */

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

/** ₹1,23,456.78 */
export function formatINR(value, { decimals = 2 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0.00';
  if (decimals === 0) return inrWholeFormatter.format(num);
  return inrFormatter.format(num);
}

/** ₹0 if tiny, otherwise grouped without forced decimals. */
export function formatAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return Math.abs(num) >= 1000 ? inrWholeFormatter.format(num) : formatINR(num);
}

/** ₹1.25L / ₹1.2Cr for large market-cap style figures (values in ₹). */
export function formatCompactINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${compactFormatter.format(num)}`;
}

/** Market-cap figures arrive in crores. */
export function formatMarketCap(crore) {
  const num = Number(crore);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L Cr`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(2)} K Cr`;
  return `₹${num.toFixed(0)} Cr`;
}

export function formatNumber(value, { decimals = 2 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/** 12,450 or 1.25M for volumes. */
export function formatCompactNumber(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return compactFormatter.format(num);
}

/**
 * +2.34% / -1.10% / 0.00%
 * @param {number} value percentage value (already x100)
 */
export function formatPercent(value, { sign = true, decimals = 2 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0.00%';
  const prefix = sign && num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(decimals)}%`;
}

export function formatShares(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return numberFormatter.format(num);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/** "2 min ago", "3 days ago" */
export function timeAgo(value) {
  if (!value) return '';
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  return formatDate(date);
}

/** Sign-aware class name for profit/loss styling. */
export function pnlClass(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return 'text-muted';
  return num > 0 ? 'text-up' : 'text-down';
}

/** Tiny class-name joiner (no dependency). */
export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}
