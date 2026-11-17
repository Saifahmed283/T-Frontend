import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { SeriesPoint, StatusSlice } from "../analytics"

/* Recharts wrappers used by the analytics surfaces. Colours are read from the
   workspace CSS variables so every chart follows the light/dark toggle with no
   JavaScript re-render. Charts are client-only: the dashboard route renders a
   skeleton on the server, so these never run during pre-rendering. */

const AXIS = "var(--ws-chart-axis)"
const GRID = "var(--ws-chart-grid)"
const GOLD = "var(--ws-gold)"
const GOLD_2 = "var(--ws-gold-2)"

const TOOLTIP_STYLE = {
  background: "var(--ws-surface-raised)",
  border: "1px solid var(--ws-line)",
  borderRadius: "10px",
  color: "var(--ws-ink)",
  fontFamily: "var(--font-sans)",
  fontSize: "12px",
  boxShadow: "var(--ws-shadow-lg)",
} as const

function shortSeries(data: SeriesPoint[]) {
  /* Keep axis labels legible: show at most six ticks. */
  return data.map((point, index) => ({
    ...point,
    tick:
      data.length <= 7 ? point.label : index % Math.ceil(data.length / 6) === 0 ? point.label : "",
  }))
}

export function AreaTrend({
  data,
  height = 260,
  label,
}: {
  data: SeriesPoint[]
  height?: number
  label: string
}) {
  const series = shortSeries(data)
  const id = "tm-area-gradient"
  return (
    <div className="chart-area" style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GOLD} stopOpacity={0.42} />
              <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="tick"
            axisLine={false}
            tickLine={false}
            tick={{ fill: AXIS, fontSize: 10 }}
            interval={0}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: AXIS, fontSize: 10 }}
            allowDecimals={false}
            width={40}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: AXIS, marginBottom: 4 }}
            itemStyle={{ color: "var(--ws-ink)" }}
            cursor={{ stroke: GOLD, strokeOpacity: 0.35 }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name="Published"
            stroke={GOLD_2}
            strokeWidth={2.5}
            fill={`url(#${id})`}
            activeDot={{ r: 5, stroke: GOLD, strokeWidth: 2, fill: GOLD_2 }}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

const SLICE_COLORS: Record<StatusSlice["tone"], string> = {
  success: "var(--ws-chart-success)",
  brand: "var(--ws-chart-brand)",
  warning: "var(--ws-chart-warning)",
  neutral: "var(--ws-chart-neutral)",
}

export function StatusDonut({
  data,
  height = 220,
  label,
}: {
  data: StatusSlice[]
  height?: number
  label: string
}) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0)
  return (
    <div className="chart-donut" style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((slice) => (
              <Cell key={slice.status} fill={SLICE_COLORS[slice.tone]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: "var(--ws-ink)" }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="chart-donut__center" aria-hidden="true">
        <strong>{total}</strong>
        <span>records</span>
      </div>
    </div>
  )
}

export function ActivityBars({
  data,
  height = 150,
  label,
}: {
  data: SeriesPoint[]
  height?: number
  label: string
}) {
  const series = shortSeries(data)
  return (
    <div className="chart-bars" style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="tick"
            axisLine={false}
            tickLine={false}
            tick={{ fill: AXIS, fontSize: 9 }}
            interval={0}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: AXIS, fontSize: 9 }}
            allowDecimals={false}
            width={34}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            itemStyle={{ color: "var(--ws-ink)" }}
            cursor={{ fill: "var(--ws-chart-hover)" }}
          />
          <Bar dataKey="value" name="Activity" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {series.map((point, index) => (
              <Cell
                key={point.label}
                fill={index === series.length - 1 ? GOLD_2 : "var(--ws-chart-brand-soft)"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
