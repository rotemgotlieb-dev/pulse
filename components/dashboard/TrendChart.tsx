"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface DataPoint {
  date: string;
  score: number;
}

interface TrendChartProps {
  data: DataPoint[];
  dateRange: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-[var(--radius-md)] border px-3 py-2 shadow-lg"
      style={{
        background: "var(--bg-overlay)",
        borderColor: "var(--border-default)",
      }}
    >
      <p className="text-[11px] text-text-tertiary mb-0.5">{label}</p>
      <p className="text-[14px] font-semibold font-mono text-accent">
        {payload[0].value}
      </p>
    </div>
  );
}

export function TrendChart({ data }: TrendChartProps) {
  return (
    <div className="bg-bg-card border border-border-subtle rounded-[var(--radius-lg)] p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-[16px] font-semibold text-text-primary">
          Health Trend
        </h3>
      </div>

      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
          >
            <CartesianGrid
              stroke="var(--border-subtle)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--text-tertiary)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => {
                const d = new Date(v);
                return `${d.getMonth() + 1}/${d.getDate()}`;
              }}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[50, 100]}
              tick={{ fill: "var(--text-tertiary)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="score"
              stroke="var(--accent)"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 4,
                fill: "var(--accent)",
                stroke: "var(--bg-card)",
                strokeWidth: 2,
              }}
              animationDuration={600}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
