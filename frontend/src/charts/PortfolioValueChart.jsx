import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatDateTime } from '../utils/format';

function TooltipContent({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 shadow-card">
      <p className="text-[11px] font-medium text-muted">{row.label}</p>
      <p className="mt-0.5 text-sm font-bold text-ink tabular">{formatINR(row.value)}</p>
      <p className="text-[11px] text-muted tabular">Cash {formatINR(row.cash)}</p>
    </div>
  );
}

/**
 * Portfolio value over time (daily snapshots captured by the backend).
 * @param {{history: Array<{date: string, value: number, cash: number}>, height?: number}} props
 */
export default function PortfolioValueChart({ history = [], height = 280, referenceValue }) {
  const data = useMemo(
    () =>
      history.map((item) => ({
        t: new Date(`${item.date}T15:30:00+05:30`).getTime(),
        label: formatDateTime(`${item.date}T15:30:00+05:30`),
        value: Number(item.value) || 0,
        cash: Number(item.cash) || 0,
      })),
    [history]
  );

  if (data.length === 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line">
        <p className="text-sm font-medium text-muted">No history yet</p>
        <p className="text-xs text-muted">
          Your value chart fills in as you trade over the next few days.
        </p>
      </div>
    );
  }

  const values = data.map((d) => d.value);
  if (referenceValue) values.push(referenceValue);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max((max - min) * 0.2, max * 0.005, 100);

  const first = data[0].value;
  const last = data[data.length - 1].value;
  const stroke = last >= first ? 'rgb(var(--up))' : 'rgb(var(--down))';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="portfolio-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.3} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid stroke="rgb(var(--border))" strokeDasharray="3 4" vertical={false} />

          <XAxis
            dataKey="t"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(value) =>
              new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
            }
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            axisLine={{ stroke: 'rgb(var(--border))' }}
            tickLine={false}
            minTickGap={38}
            dy={6}
          />

          <YAxis
            orientation="right"
            domain={[Math.max(0, min - pad), max + pad]}
            tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={72}
          />

          <Tooltip content={<TooltipContent />} cursor={{ stroke: 'rgb(var(--brand))', strokeDasharray: '4 4' }} />

          <Area
            type="monotone"
            dataKey="value"
            stroke={stroke}
            strokeWidth={2.2}
            fill="url(#portfolio-grad)"
            dot={data.length <= 8 ? { r: 3, strokeWidth: 2, stroke: 'rgb(var(--card))' } : false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--card))' }}
            animationDuration={600}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
