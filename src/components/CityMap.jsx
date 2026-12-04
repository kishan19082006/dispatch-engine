import { ARENA, GRID, xy, zoneLabel } from '../lib/dispatch'

const CELL = 56

// Interactive 6x6 city grid supporting 3 visual lenses:
// - 'smart': batched 2-opt routes + cluster rings
// - 'naive': greedy FIFO routes (highlights cross-city deadhead)
// - 'diff': overlays naive (coral dashed) vs smart (emerald solid)
export default function CityMap({
  waiting,
  drivers,
  smartAssignments,
  naiveAssignments,
  surge,
  mapMode,
  selectedZone,
  onSelectZone,
  spikePulse
}) {
  const center = (z) => ({ cx: xy(z).x * CELL + CELL / 2, cy: xy(z).y * CELL + CELL / 2 })
  const driverById = Object.fromEntries(drivers.map((d) => [d.id, d]))
  const reqById = Object.fromEntries(waiting.map((r) => [r.id, r]))

  const renderLines = (list, className) =>
    list.map((a) => {
      const d = driverById[a.driverId]
      const r = reqById[a.reqId]
      if (!d || !r) return null
      const p = center(d.zone)
      const q = center(r.zone)
      return <line key={`${className}-${a.reqId}`} x1={p.cx} y1={p.cy} x2={q.cx} y2={q.cy} className={className} />
    })

  return (
    <svg className="map" viewBox={`0 0 ${GRID * CELL} ${GRID * CELL}`} role="img" aria-label="Interactive city zone map">
      {surge.map((s, z) => {
        const isArena = z === ARENA
        const isSelected = z === selectedZone
        const x = xy(z).x * CELL
        const y = xy(z).y * CELL
        const intensity = Math.min(0.68, ((s - 1) / 2) * 0.68)
        return (
          <g
            key={z}
            className="cell-group"
            onClick={() => onSelectZone(z)}
            role="button"
            tabIndex={0}
            aria-label={`Inspect zone ${zoneLabel(z)}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelectZone(z)
              }
            }}
          >
            <rect
              x={x}
              y={y}
              width={CELL}
              height={CELL}
              className={`cell ${isArena ? 'cell-arena' : ''} ${isSelected ? 'cell-selected' : ''}`}
              style={{ fill: `rgba(244, 63, 94, ${intensity})` }}
            />
            <text x={x + 5} y={y + 13} className="cell-label">
              {zoneLabel(z)}{isArena ? ' ★' : ''}
            </text>
            {s > 1.05 && (
              <text x={x + CELL - 5} y={y + CELL - 6} textAnchor="end" className="cell-surge">
                {s.toFixed(1)}x
              </text>
            )}
          </g>
        )
      })}

      {/* Radar shockwave on Arena when a demand spike triggers */}
      {spikePulse && (
        <circle
          cx={center(ARENA).cx}
          cy={center(ARENA).cy}
          r={CELL * 1.4}
          className="arena-pulse"
        />
      )}

      {/* Route overlays */}
      {(mapMode === 'naive' || mapMode === 'diff') && renderLines(naiveAssignments, 'match-line-naive')}
      {(mapMode === 'smart' || mapMode === 'diff') && renderLines(smartAssignments, 'match-line-smart')}

      {/* Drivers */}
      {drivers.map((d) => (
        <circle
          key={d.id}
          {...center(d.zone)}
          r="7.5"
          className={d.status === 'available' ? 'dot-free' : 'dot-busy'}
        >
          <title>{d.name} ({d.status}) · {zoneLabel(d.zone)}</title>
        </circle>
      ))}

      {/* Waiting riders */}
      {waiting.map((r) => {
        const c = center(r.zone)
        return (
          <rect key={r.id} x={c.cx - 5} y={c.cy - 5} width="10" height="10" rx="2.5" className="dot-req">
            <title>{r.rider} · {zoneLabel(r.zone)}</title>
          </rect>
        )
      })}
    </svg>
  )
}
