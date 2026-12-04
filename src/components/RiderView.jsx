import { useState } from 'react'
import { ARENA, ZONES, zoneLabel } from '../lib/dispatch'
import CityMap from './CityMap'

export default function RiderView({
  user,
  requests,
  drivers,
  smart,
  naive,
  surge,
  onBookRide,
  onCancelRide,
  onCompleteRide,
  onDispatchNow
}) {
  const [pickupZone, setPickupZone] = useState(ARENA)
  const myRides = requests.filter((r) => r.rider.toLowerCase() === user.name.toLowerCase())
  const activeRide = myRides.find((r) => r.status !== 'done')

  const smartMult = surge.smart[pickupZone] ?? 1
  const naiveMult = surge.naive[pickupZone] ?? 1
  const baseFare = 120
  const estFare = Math.round(baseFare * smartMult)
  const naiveFare = Math.round(baseFare * naiveMult)
  const savings = Math.max(0, naiveFare - estFare)

  const driverById = Object.fromEntries(drivers.map((d) => [d.id, d]))

  const handleBook = (e) => {
    e.preventDefault()
    onBookRide({ rider: user.name, zone: Number(pickupZone) })
  }

  return (
    <div className="grid two">
      <div className="stack">
        <section className="panel">
          <h2>Book a Ride</h2>
          <p className="muted small-text" style={{ marginBottom: 14 }}>
            Choose your pickup zone. Our EMA surge stabilizer protects you from sudden price spikes.
          </p>

          <form className="form" onSubmit={handleBook} style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>
            <label>
              Pickup Zone (click on map or select)
              <select value={pickupZone} onChange={(e) => setPickupZone(Number(e.target.value))}>
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {zoneLabel(z)} {z === ARENA ? '(Arena ★)' : ''} — {surge.smart[z].toFixed(2)}x
                  </option>
                ))}
              </select>
            </label>

            <div className="fare-box">
              <div>
                <span className="muted small-text">Stabilized Fare</span>
                <strong className="good">₹{estFare} ({smartMult.toFixed(2)}x)</strong>
              </div>
              <div>
                <span className="muted small-text">Unregulated Surge</span>
                <strong className="hot">₹{naiveFare} ({naiveMult.toFixed(2)}x)</strong>
              </div>
              <div>
                <span className="muted small-text">Surge Protection</span>
                <strong>{savings > 0 ? `Saved ₹${savings}` : 'Stable'}</strong>
              </div>
            </div>

            <div className="row">
              <button type="submit" className="btn primary" disabled={Boolean(activeRide)}>
                {activeRide ? 'Ride in progress…' : 'Request Ride Now'}
              </button>
              {activeRide?.status === 'waiting' && (
                <button type="button" className="btn" onClick={onDispatchNow}>
                  Run Instant Match
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel">
          <h2>Your Active &amp; Recent Rides</h2>
          {myRides.length === 0 ? (
            <p className="empty">No rides booked yet. Select a zone above and click Request Ride Now.</p>
          ) : (
            <ul className="list">
              {myRides.map((r) => {
                const drv = r.driverId ? driverById[r.driverId] : null
                return (
                  <li key={r.id}>
                    <div>
                      <strong>Pickup at {zoneLabel(r.zone)}</strong>
                      <div className="muted small-text">
                        {r.status === 'waiting' && 'Searching for optimal nearby driver…'}
                        {r.status === 'matched' && `Driver ${drv?.name || 'Assigned'} · ${r.pickupDist ?? '?'} blocks away`}
                        {r.status === 'done' && 'Trip completed'}
                      </div>
                    </div>
                    <div className="row">
                      <span className={`badge ${r.status}`}>{r.status}</span>
                      {r.status === 'waiting' && (
                        <button type="button" className="btn small danger" onClick={() => onCancelRide(r)}>Cancel</button>
                      )}
                      {r.status === 'matched' && (
                        <button type="button" className="btn small primary" onClick={() => onCompleteRide(r)}>Complete Trip</button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Live City Map</h2>
            <p className="muted small-text">Click any zone to set your pickup point.</p>
          </div>
          <span className="mono-chip">Pickup: {zoneLabel(pickupZone)}</span>
        </div>
        <CityMap
          waiting={requests.filter((r) => r.status === 'waiting')}
          drivers={drivers}
          smartAssignments={smart}
          naiveAssignments={naive}
          surge={surge.smart}
          mapMode="smart"
          selectedZone={pickupZone}
          onSelectZone={setPickupZone}
          spikePulse={false}
        />
        <p className="legend muted small-text">
          <span className="leg-dot free" /> Available driver · <span className="leg-sq" /> Waiting rider · <span className="leg-line smart" /> Optimal pickup route
        </p>
      </section>
    </div>
  )
}
