// Tiny hand-built SVG line chart (no chart library). Y range is fixed 1x..3x so charts are comparable.
export default function Sparkline({ series, color, label }) {
  const W = 220, H = 56
  const pts = series.map((v, i) => {
    const x = series.length > 1 ? (i / (series.length - 1)) * W : W
    const y = H - 4 - ((v - 1) / 2) * (H - 8)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <line x1="0" x2={W} y1={H - 4} y2={H - 4} className="spark-base" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
