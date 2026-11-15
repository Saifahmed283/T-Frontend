/* Sparkline — a dependency-free trend line for dense dashboard surfaces.

   Deliberately tiny: no axes, no labels, no tooltip. It exists to answer
   "is this going up or down?" at a glance, never to carry precise values —
   the number beside it does that. Coordinates are rounded to 2 decimals so
   the server and client agree on every point. */

export function Sparkline({
  values,
  width = 120,
  height = 32,
  tone = "gold",
  label,
}: {
  values: number[]
  width?: number
  height?: number
  tone?: "gold" | "ok" | "muted"
  label: string
}) {
  const series = values.length > 1 ? values : [0, 0]
  const max = Math.max(...series)
  const min = Math.min(...series)
  const span = max - min || 1
  const step = width / (series.length - 1)
  const pad = 3

  const points = series.map((value, index) => {
    const x = Math.round(index * step * 100) / 100
    const y =
      Math.round(
        (height - pad - ((value - min) / span) * (height - pad * 2)) * 100,
      ) / 100
    return [x, y] as const
  })

  const line = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`)
    .join(" ")
  const area = `${line} L${width} ${height} L0 ${height} Z`
  const [lastX, lastY] = points[points.length - 1]

  return (
    <svg
      className={`spark spark-${tone}`}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <path className="spark-area" d={area} />
      <path className="spark-line" d={line} />
      <circle className="spark-dot" cx={lastX} cy={lastY} r={2.4} />
    </svg>
  )
}
