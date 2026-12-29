import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatPercent } from '../utils/format';
import { sectorColor } from '../utils/constants';

function BarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 shadow-card">
      <p className="text-sm font-semibold text-ink">
        {row.symbol} <span className="font-normal text-muted">· {row.name}</span>
      </p>
      <p className="text-xs text-muted tabular">Current value {formatINR(row.value)}</p>
      <p className="text-xs text-muted tabular">Invested {formatINR(row.invested)}</p>
      <p
        className={`text-xs font-semibold tabular ${
          row.returnPct > 0 ? 'text-up' : row.returnPct < 0 ? 'text-down' : 'text-muted'
        }`}
      >
        Return {formatPercent(row.returnPct)}
      </p>
    </div>
  );
}

/**
 * Horizontal bar chart comparing holding values (and their invested cost).
 * @param {{rows: Array<{symbol: string, name: string, value: number, invested: number, returnPct: number}>}} props
 */
export default function HoldingsBar({ rows = [], height = 260 }) {
  if (rows.length === 0) return null;

  const data = rows.map((row) => ({
    ...row,
    value: Number(row.value) || 0,
    invested: Number(row.invested) || 0,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 56, bottom: 4, left: 4 }}
          barCategoryGap={10}
        >
          <CartesianGrid stroke="rgb(var(--border))" strokeDasharray="3 4" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="symbol"
            width={92}
            tick={{ fill: 'rgb(var(--muted))', fontSize: 11, fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgb(var(--brand) / 0.06)' }} />
          <Bar dataKey="value" radius={[0, 6, 6, 0]} animationDuration={600}>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={sectorColor(index)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
