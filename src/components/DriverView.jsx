import { useState } from 'react'
import { ARENA, ZONES, zoneLabel } from '../lib/dispatch'
import CityMap from './CityMap'

export default function DriverView({
  user,
  requests,
  drivers,
  smart,
  naive,
  surge,
  onSaveDriver,
  onCompleteTrip,
  onDispatchNow
}) {
  const existingDriver = drivers.find((d) => d.name.toLowerCase() === user.name.toLowerCase()) || drivers[0]
  const [zone, setZone] = useState(existingDriver?.zone ?? ARENA)

  const activeTrip = existingDriver
    ? requests.find((r) => r.status === 'matched' && r.driverId === existingDriver.id)
    : null

  const handleUpdateZone = (nextZone) => {
    setZone(nextZone)
    if (existingDriver) {
      onSaveDriver({ name: existingDriver.name, zone: nextZone }, existingDriver.id)
    }
  }

  return (
    <div className="grid two">
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Driver Console · {existingDriver?.name || user.name}</h2>
            <span className={`badge ${existingDriver?.status || 'available'}`}>
              {existingDriver?.status || 'available'}
            </span>
          </div>

          <label style={{ display: 'grid', gap: 6, marginBottom: 14, fontSize: '0.84rem', fontWeight: 600, color: 'var(--muted)' }}>
            Current Driver Zone (click map or choose)
            <select value={existingDriver?.zone ?? zone} onChange={(e) => handleUpdateZone(Number(e.target.value))}>
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {zoneLabel(z)} {z === ARENA ? '(Arena ★)' : ''} — Surge {surge.smart[z].toFixed(2)}x
                </option>
              ))}
            </select>
          </label>

          {activeTrip ? (
            <div className="fare-box" style={{ gridTemplateColumns: '1fr auto', alignItems: 'center' }}>
              <div>
                <span className="muted small-text">Assigned Pickup</span>
                <strong>{activeTrip.rider} at {zoneLabel(activeTrip.zone)}</strong>
                <span className="muted small-text" style={{ display: 'block' }}>
                  Distance: {activeTrip.pickupDist ?? 0} blocks · Surge {surge.smart[activeTrip.zone].toFixed(2)}x
                </span>
              </div>
              <button type="button" className="btn primary" onClick={() => onCompleteTrip(activeTrip)}>
                Complete Trip
              </button>
            </div>
          ) : (
            <div className="empty">
              <p style={{ margin: '0 0 10px' }}>No active trip assigned yet.</p>
              <button type="button" className="btn primary" onClick={onDispatchNow}>
                Accept Next Batched Match
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Nearby Waiting Riders</h2>
          <ul className="list">
            {requests.filter((r) => r.status === 'waiting').slice(0, 6).map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{r.rider}</strong>
                  <span className="muted small-text" style={{ display: 'block' }}>
                    Zone {zoneLabel(r.zone)} · Surge {surge.smart[r.zone].toFixed(2)}x
                  </span>
                </div>
                <span className="badge waiting">waiting</span>
              </li>
            ))}
            {requests.filter((r) => r.status === 'waiting').length === 0 && (
              <p className="empty">All waiting riders have been matched.</p>
            )}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>City Demand &amp; Surge Map</h2>
            <p className="muted small-text">Click a zone to reposition your vehicle.</p>
          </div>
          <span className="mono-chip">You: {zoneLabel(existingDriver?.zone ?? zone)}</span>
        </div>
        <CityMap
          waiting={requests.filter((r) => r.status === 'waiting')}
          drivers={drivers}
          smartAssignments={smart}
          naiveAssignments={naive}
          surge={surge.smart}
          mapMode="smart"
          selectedZone={existingDriver?.zone ?? zone}
          onSelectZone={handleUpdateZone}
          spikePulse={false}
        />
      </section>
    </div>
  )
}
