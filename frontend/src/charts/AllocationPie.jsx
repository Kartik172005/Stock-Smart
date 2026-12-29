import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatINR } from '../utils/format';
import { sectorColor } from '../utils/constants';

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 shadow-card">
      <p className="text-sm font-semibold text-ink">{slice.name || slice.label}</p>
      <p className="text-xs text-muted tabular">
        {formatINR(slice.value)} · {slice.percentage ?? 0}%
      </p>
    </div>
  );
}

function renderLegend(props) {
  const { payload } = props;
  return (
    <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
      {payload.map((entry) => (
        <li key={entry.value} className="flex items-center gap-1.5 text-[11px] text-muted">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm"
            style={{ backgroundColor: entry.color }}
            aria-hidden="true"
          />
          <span className="font-medium">{entry.value}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Donut chart for portfolio allocation (holdings + idle cash).
 * @param {{slices: Array<{label: string, name: string, value: number, percentage: number}>}} props
 */
export default function AllocationPie({ slices = [], height = 260 }) {
  if (slices.length === 0) return null;

  const data = slices.map((slice, index) => ({
    ...slice,
    fill: slice.kind === 'cash' ? '#64748b' : sectorColor(index),
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="rgb(var(--card))"
            strokeWidth={2}
            animationDuration={600}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip content={<PieTooltip />} />
          <Legend content={renderLegend} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
