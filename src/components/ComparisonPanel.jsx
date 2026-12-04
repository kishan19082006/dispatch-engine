import Sparkline from './Sparkline'
import { avgPickup } from '../lib/dispatch'
import { swing } from '../lib/surge'

// INNOVATION: live "Naive vs Smart" scoreboard computed on the current city state.
export default function ComparisonPanel({ naive, smart, hist }) {
  const n = avgPickup(naive), s = avgPickup(smart)
  const gain = n > 0 ? Math.round(((n - s) / n) * 100) : 0
  return (
    <section className="panel">
      <h2>Naive vs smart dispatch</h2>
      <div className="compare">
        <div><span className="muted">Closest-driver</span><strong>{n.toFixed(2)} zones</strong></div>
        <div><span className="muted">Batched pickup</span><strong className="good">{s.toFixed(2)} zones</strong></div>
        <div><span className="muted">Distance saved</span><strong className="good">{gain}%</strong></div>
      </div>
      {naive.length === 0 && <p className="empty">No waiting requests to compare. Add one or simulate a demand spike.</p>}
      <div className="sparks">
        <figure>
          <figcaption>Naive surge, peak zone · swing {swing(hist.naive).toFixed(2)}x/tick</figcaption>
          <Sparkline series={hist.naive} color="#f97316" label="Naive surge history" />
        </figure>
        <figure>
          <figcaption>Smoothed surge, peak zone · swing {swing(hist.smart).toFixed(2)}x/tick</figcaption>
          <Sparkline series={hist.smart} color="#10b981" label="Smoothed surge history" />
        </figure>
      </div>
    </section>
  )
}
