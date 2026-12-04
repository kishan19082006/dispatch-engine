import { ZONES, zoneLabel } from '../lib/dispatch'

// Shows the 5 hottest zones: price riders actually pay (smoothed) vs what naive pricing would charge.
export default function SurgePanel({ surge, live, onToggleLive, onTick }) {
  const top = ZONES.map((z) => ({ z, smart: surge.smart[z], naive: surge.naive[z] }))
    .sort((a, b) => b.smart - a.smart || b.naive - a.naive).slice(0, 5)
  return (
    <section className="panel">
      <div className="row between">
        <h2>Zone surge pricing</h2>
        <div className="row">
          <label className="check"><input type="checkbox" checked={live} onChange={onToggleLive} /> Live pricing</label>
          <button className="btn small" onClick={onTick}>Tick now</button>
        </div>
      </div>
      <table>
        <thead><tr><th>Zone</th><th>Smoothed (charged)</th><th>Naive (comparison)</th></tr></thead>
        <tbody>
          {top.map((t) => (
            <tr key={t.z}>
              <td>{zoneLabel(t.z)}</td>
              <td><strong>{t.smart.toFixed(2)}x</strong></td>
              <td className="muted">{t.naive.toFixed(2)}x</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small-text">Smoothed price = EMA of the demand/supply gap, capped at ±0.15x per tick.</p>
    </section>
  )
}
