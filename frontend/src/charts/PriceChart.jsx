import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../utils/format';

function niceDomain(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max((max - min) * 0.18, max * 0.004, 0.5);
  return [Math.max(0, min - pad), max + pad];
}

function formatAxisTime(value, range) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (range === '1D') {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (range === '1W' || range === '1M') {
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

function ChartTooltip({ active, payload, label, range }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const date = new Date(label);

  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 shadow-card">
      <p className="text-[11px] font-medium text-muted">
        {range === '1D'
          ? date.toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })
          : date.toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
      </p>
      <p className="mt-0.5 text-sm font-bold text-ink tabular">{formatINR(point.p)}</p>
      {point.prev !== undefined && point.prev !== null && (
        <p className="text-[11px] text-muted tabular">
          vs previous close {formatINR(point.prev)}
        </p>
      )}
    </div>
  );
}

/**
 * Interactive price chart (area) used on the stock detail page.
 * @param {{points: Array<{t: string, p: number}>, range: string, height?: number, showGrid?: boolean}} props
 */
export default function PriceChart({ points = [], range = '1M', height = 320, showGrid = true }) {
  const data = useMemo(
    () =>
      points.map((point) => ({
        t: new Date(point.t).getTime(),
        p: Number(point.p),
      })),
    [points]
  );

  if (data.length === 0) return null;

  const [domainMin, domainMax] = niceDomain(data.map((d) => d.p));
  const first = data[0].p;
  const last = data[data.length - 1].p;
  const positive = last >= first;
  const stroke = positive ? 'rgb(var(--up))' : 'rgb(var(--down))';
  const gradientId = `price-grad-${range}`;

  return (
    <div style={{ width: '100%', height }} className="relative">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.32} />
              <stop offset="95%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>

          {showGrid && (
            <CartesianGrid stroke="rgb(var(--border))" strokeDasharray="3 4" vertical={false} />
          )}

          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(value) => formatAxisTime(value, range)}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            axisLine={{ stroke: 'rgb(var(--border))' }}
            tickLine={false}
            minTickGap={44}
            dy={6}
          />

          <YAxis
            orientation="right"
            domain={[domainMin, domainMax]}
            tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={72}
          />

          <Tooltip
            content={<ChartTooltip range={range} />}
            cursor={{ stroke: 'rgb(var(--brand))', strokeDasharray: '4 4' }}
          />

          <Area
            type="monotone"
            dataKey="p"
            stroke={stroke}
            strokeWidth={2.2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--card))' }}
            animationDuration={600}
          />

          <ReferenceLine
            y={first}
            stroke="rgb(var(--muted))"
            strokeDasharray="4 4"
            strokeOpacity={0.5}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
