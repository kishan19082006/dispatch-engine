import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from './lib/storage'
import { SEED_DRIVERS, SEED_REQUESTS, SEED_SURGE } from './data/seed'
import { ARENA, GRID, ZONES, naiveAssign, smartAssign, avgPickup, xy, zoneLabel } from './lib/dispatch'
import { tickSurge } from './lib/surge'
import CityMap from './components/CityMap'
import ComparisonPanel from './components/ComparisonPanel'
import SurgePanel from './components/SurgePanel'
import RequestForm from './components/RequestForm'
import RequestList from './components/RequestList'
import DriverList from './components/DriverList'
import Toast from './components/Toast'
import LoginScreen from './components/LoginScreen'
import RiderView from './components/RiderView'
import DriverView from './components/DriverView'

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const nowTime = () => new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })

export default function App() {
  const [user, setUser] = useLocalStorage('dispatch.user', null)
  const [requests, setRequests] = useLocalStorage('dispatch.requests', SEED_REQUESTS)
  const [drivers, setDrivers] = useLocalStorage('dispatch.drivers', SEED_DRIVERS)
  const [surge, setSurge] = useLocalStorage('dispatch.surge', SEED_SURGE)
  const [theme, setTheme] = useLocalStorage('dispatch.theme', 'dark')

  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)
  const [live, setLive] = useState(true)
  const [matching, setMatching] = useState(false)
  const [mapMode, setMapMode] = useState('diff') // 'smart' | 'naive' | 'diff'
  const [selectedZone, setSelectedZone] = useState(ARENA)
  const [spikePulse, setSpikePulse] = useState(false)
  const [opsTab, setOpsTab] = useState('requests') // 'requests' | 'fleet'
  const [logs, setLogs] = useState([
    { id: 'init-1', time: nowTime(), kind: 'info', text: 'Engine initialized · 2-opt batching & EMA surge (±0.15x cap) active.' }
  ])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const pushLog = useCallback((text, kind = 'info') => {
    setLogs((prev) => [{ id: uid(), time: nowTime(), kind, text }, ...prev].slice(0, 6))
  }, [])

  const notify = (msg, type = 'ok') => setToast({ msg, type })
  const closeToast = useCallback(() => setToast(null), [])

  // Only waiting requests and available drivers take part in dispatch.
  const waiting = useMemo(() => requests.filter((r) => r.status === 'waiting'), [requests])
  const free = useMemo(() => drivers.filter((d) => d.status === 'available'), [drivers])
  const smart = useMemo(() => smartAssign(waiting, free), [waiting, free])
  const naive = useMemo(() => naiveAssign(waiting, free), [waiting, free])
  const peakSurge = useMemo(() => Math.max(...surge.smart), [surge.smart])

  const runTick = useCallback(() => {
    setSurge((s) => {
      const next = tickSurge(s, waiting, free)
      const maxNaive = Math.max(...next.naive)
      const maxSmart = Math.max(...next.smart)
      if (maxNaive - maxSmart >= 0.25) {
        pushLog(`SURGE DAMPED: Raw peak ${maxNaive.toFixed(2)}x → Smoothed ${maxSmart.toFixed(2)}x`, 'surge')
      }
      return next
    })
  }, [waiting, free, setSurge, pushLog])

  useEffect(() => { // live pricing: one smoothed tick every 3 seconds
    if (!live) return
    const t = setInterval(runTick, 3000)
    return () => clearInterval(t)
  }, [live, runTick])

  // ---- requests ----
  const saveRequest = (data) => {
    if (editing) {
      setRequests((rs) => rs.map((r) => (r.id === editing.id ? { ...r, ...data } : r)))
      notify('Request updated'); setEditing(null)
    } else {
      setRequests((rs) => [{ id: uid(), ...data, status: 'waiting', driverId: null, pickupDist: null }, ...rs])
      pushLog(`REQUEST: ${data.rider} queued at ${zoneLabel(data.zone)}`)
      notify('Ride requested')
    }
  }
  const deleteRequest = (r) => {
    if (r.status === 'matched') setDrivers((ds) => ds.map((d) => (d.id === r.driverId ? { ...d, status: 'available' } : d)))
    setRequests((rs) => rs.filter((x) => x.id !== r.id))
    if (editing?.id === r.id) setEditing(null)
    notify('Request removed')
  }
  const completeTrip = (r) => {
    setRequests((rs) => rs.map((x) => (x.id === r.id ? { ...x, status: 'done' } : x)))
    setDrivers((ds) => ds.map((d) => (d.id === r.driverId ? { ...d, status: 'available', zone: r.zone } : d)))
    pushLog(`TRIP DONE: Driver freed at ${zoneLabel(r.zone)}`)
    notify('Trip completed')
  }

  // ---- drivers ----
  const saveDriver = (data, id) => {
    if (id) { setDrivers((ds) => ds.map((d) => (d.id === id ? { ...d, ...data } : d))); notify('Driver updated') }
    else { setDrivers((ds) => [{ id: uid(), ...data, status: 'available' }, ...ds]); notify('Driver added') }
  }
  const deleteDriver = (d) => {
    setRequests((rs) => rs.map((r) => (r.driverId === d.id && r.status === 'matched'
      ? { ...r, status: 'waiting', driverId: null, pickupDist: null } : r)))
    setDrivers((ds) => ds.filter((x) => x.id !== d.id))
    notify('Driver removed')
  }

  // ---- dispatch + demand spikes ----
  const dispatchNow = () => {
    if (!smart.length) return notify('Nothing to dispatch: need a waiting request and an available driver.', 'warn')
    setMatching(true)
    setTimeout(() => {
      const byReq = Object.fromEntries(smart.map((a) => [a.reqId, a]))
      const busy = new Set(smart.map((a) => a.driverId))
      const nAvg = avgPickup(naive)
      const sAvg = avgPickup(smart)
      const savedPct = nAvg > 0 ? Math.round(((nAvg - sAvg) / nAvg) * 100) : 0
      setRequests((rs) => rs.map((r) => (byReq[r.id]
        ? { ...r, status: 'matched', driverId: byReq[r.id].driverId, pickupDist: byReq[r.id].dist } : r)))
      setDrivers((ds) => ds.map((d) => (busy.has(d.id) ? { ...d, status: 'busy' } : d)))
      setMatching(false)
      pushLog(`2-OPT DISPATCH: Matched ${smart.length} rides · ${nAvg.toFixed(2)} → ${sAvg.toFixed(2)} avg blocks (${savedPct}% saved)`, 'ok')
      notify(`Dispatched ${smart.length} rides · ${savedPct}% pickup distance saved`)
    }, 500)
  }

  const triggerPulse = () => {
    setSpikePulse(false)
    requestAnimationFrame(() => setSpikePulse(true))
    setTimeout(() => setSpikePulse(false), 1800)
  }

  const simulateConcertSpike = () => {
    const a = xy(ARENA)
    const burst = Array.from({ length: 12 }, (_, i) => {
      const x = clamp(a.x + Math.round(Math.random() * 2 - 1), 0, GRID - 1)
      const y = clamp(a.y + Math.round(Math.random() * 2 - 1), 0, GRID - 1)
      return { id: uid() + i, rider: `Concert guest ${i + 1}`, zone: x + y * GRID, status: 'waiting', driverId: null, pickupDist: null }
    })
    setRequests((rs) => [...burst, ...rs]); setLive(true); setSelectedZone(ARENA)
    triggerPulse()
    pushLog('SPIKE (CONCERT): +12 requests clustered around Arena C3', 'warn')
    notify('Concert spike: 12 new requests near Arena C3', 'warn')
  }

  const simulateRainSpike = () => {
    const burst = Array.from({ length: 10 }, (_, i) => {
      const z = ZONES[Math.floor(Math.random() * ZONES.length)]
      return { id: uid() + 'r' + i, rider: `Rain rider ${i + 1}`, zone: z, status: 'waiting', driverId: null, pickupDist: null }
    })
    setRequests((rs) => [...burst, ...rs]); setLive(true)
    pushLog('SPIKE (RAINFALL): +10 city-wide requests across all zones', 'warn')
    notify('Heavy rainfall: 10 new city-wide requests', 'warn')
  }

  const resetDemo = () => {
    setRequests(SEED_REQUESTS); setDrivers(SEED_DRIVERS); setSurge(SEED_SURGE); setEditing(null)
    pushLog('RESET: Restored seed fleet, requests, and baseline surge')
    notify('Demo data reset')
  }

  if (!user) {
    return (
      <>
        <LoginScreen
          onLogin={(u) => {
            setUser(u)
            notify(`Signed in as ${u.name} (${u.role})`)
          }}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        />
        <Toast toast={toast} onClose={closeToast} />
      </>
    )
  }

  // Zone Inspector calculations
  const zoneWaiting = waiting.filter((r) => r.zone === selectedZone).length
  const zoneFree = free.filter((d) => d.zone === selectedZone).length
  const zoneNaiveSurge = surge.naive[selectedZone] ?? 1
  const zoneSmartSurge = surge.smart[selectedZone] ?? 1

  return (
    <div className="app">
      <header className="top">
        <div className="brand-block">
          <div className="brand-badge" aria-hidden="true">DE</div>
          <div>
            <div className="title-row">
              <h1>Dispatch Engine</h1>
              <span className={`live-pill ${live ? 'is-live' : ''}`}>
                <span className="live-dot" aria-hidden="true" />
                {live ? 'Live EMA Pricing' : 'Pricing Paused'}
              </span>
              <span className="mono-chip">{user.name} · {user.role}</span>
            </div>
            <p className="muted">Batched 2-opt driver matching &amp; damped surge control across a 6×6 urban road grid.</p>
          </div>
        </div>

        <div className="row actions">
          <div className="lens-toggle" role="group" aria-label="Switch user role">
            <button type="button" className={user.role === 'rider' ? 'is-active' : ''} onClick={() => setUser({ ...user, role: 'rider' })}>Rider</button>
            <button type="button" className={user.role === 'driver' ? 'is-active' : ''} onClick={() => setUser({ ...user, role: 'driver' })}>Driver</button>
            <button type="button" className={user.role === 'dispatcher' ? 'is-active' : ''} onClick={() => setUser({ ...user, role: 'dispatcher' })}>Ops</button>
          </div>
          <button
            type="button"
            className="btn theme-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button type="button" className="btn" onClick={() => setUser(null)}>Sign out</button>
        </div>
      </header>

      {user.role === 'rider' && (
        <main>
          <RiderView
            user={user}
            requests={requests}
            drivers={drivers}
            smart={smart}
            naive={naive}
            surge={surge}
            onBookRide={saveRequest}
            onCancelRide={deleteRequest}
            onCompleteRide={completeTrip}
            onDispatchNow={dispatchNow}
          />
        </main>
      )}

      {user.role === 'driver' && (
        <main>
          <DriverView
            user={user}
            requests={requests}
            drivers={drivers}
            smart={smart}
            naive={naive}
            surge={surge}
            onSaveDriver={saveDriver}
            onCompleteTrip={completeTrip}
            onDispatchNow={dispatchNow}
          />
        </main>
      )}

      {user.role === 'dispatcher' && (
        <>
          <div className="ops-toolbar">
            <button className="btn primary" onClick={dispatchNow} disabled={matching}>
              {matching ? 'Optimizing 2-opt…' : `Dispatch ${waiting.length} waiting`}
            </button>
            <button className="btn warn" onClick={simulateConcertSpike}>Concert spike (C3)</button>
            <button className="btn warn" onClick={simulateRainSpike}>Heavy rainfall</button>
            <button className="btn" onClick={resetDemo}>Reset demo</button>
          </div>

          <section className="kpi-strip" aria-label="Live fleet telemetry">
            <div className="kpi-card">
              <span className="kpi-label">Waiting Queue</span>
              <strong className="kpi-value">{waiting.length}</strong>
              <span className="kpi-sub">Active rider requests</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Available Fleet</span>
              <strong className="kpi-value good">{free.length} <span className="kpi-dim">/ {drivers.length}</span></strong>
              <span className="kpi-sub">Ready for batching</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Batched Avg Pickup</span>
              <strong className="kpi-value">{avgPickup(smart).toFixed(2)} <span className="kpi-dim">blocks</span></strong>
              <span className="kpi-sub">vs {avgPickup(naive).toFixed(2)} naive FIFO</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Peak Zone Surge</span>
              <strong className={`kpi-value ${peakSurge >= 1.75 ? 'hot' : ''}`}>{peakSurge.toFixed(2)}x</strong>
              <span className="kpi-sub">Capped ±0.15x / tick</span>
            </div>
          </section>

          <main>
            <div className="grid two">
              <div className="stack">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>City Dispatch Radar</h2>
                      <p className="muted small-text">Click any zone (A1–F6) to inspect surge damping. Switch lenses to compare routes.</p>
                    </div>
                    <div className="lens-toggle" role="group" aria-label="Map route overlay mode">
                      <button type="button" className={mapMode === 'diff' ? 'is-active' : ''} onClick={() => setMapMode('diff')}>Compare</button>
                      <button type="button" className={mapMode === 'smart' ? 'is-active' : ''} onClick={() => setMapMode('smart')}>Smart</button>
                      <button type="button" className={mapMode === 'naive' ? 'is-active' : ''} onClick={() => setMapMode('naive')}>Naive</button>
                    </div>
                  </div>

                  <CityMap
                    waiting={waiting}
                    drivers={drivers}
                    smartAssignments={smart}
                    naiveAssignments={naive}
                    surge={surge.smart}
                    mapMode={mapMode}
                    selectedZone={selectedZone}
                    onSelectZone={setSelectedZone}
                    spikePulse={spikePulse}
                  />

                  <p className="legend muted small-text">
                    <span className="leg-dot free" /> Free driver · <span className="leg-dot busy" /> Busy · <span className="leg-sq" /> Rider ·
                    <span className="leg-line smart" /> Smart 2-opt · <span className="leg-line naive" /> Naive FIFO
                  </p>

                  <div className="zone-inspector" aria-live="polite">
                    <div className="zi-head">
                      <span className="mono-chip">Zone {zoneLabel(selectedZone)} {selectedZone === ARENA ? '· Arena Hotspot' : ''}</span>
                      <span className="muted small-text">{zoneWaiting} waiting · {zoneFree} free drivers</span>
                    </div>
                    <div className="zi-metrics">
                      <div>
                        <span>Raw Naive Surge</span>
                        <strong className="hot">{zoneNaiveSurge.toFixed(2)}x</strong>
                      </div>
                      <div>
                        <span>Smoothed EMA Surge</span>
                        <strong className="good">{zoneSmartSurge.toFixed(2)}x</strong>
                      </div>
                      <div>
                        <span>Whipsaw Prevented</span>
                        <strong>{Math.abs(zoneNaiveSurge - zoneSmartSurge).toFixed(2)}x</strong>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="panel telemetry-panel">
                  <div className="panel-head">
                    <h2>Engine Telemetry</h2>
                    <span className="mono-chip">Real-time log</span>
                  </div>
                  <ul className="telemetry-log">
                    {logs.map((entry) => (
                      <li key={entry.id} className={`log-${entry.kind}`}>
                        <span className="log-time">{entry.time}</span>
                        <span className="log-text">{entry.text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="stack">
                <ComparisonPanel naive={naive} smart={smart} hist={surge.hist} />
                <SurgePanel surge={surge} live={live} onToggleLive={() => setLive((v) => !v)} onTick={runTick} />

                <section className="panel">
                  <div className="panel-head">
                    <div className="lens-toggle" role="tablist" aria-label="Operations panels">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={opsTab === 'requests'}
                        className={opsTab === 'requests' ? 'is-active' : ''}
                        onClick={() => setOpsTab('requests')}
                      >
                        Ride Requests ({requests.length})
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={opsTab === 'fleet'}
                        className={opsTab === 'fleet' ? 'is-active' : ''}
                        onClick={() => setOpsTab('fleet')}
                      >
                        Driver Fleet ({drivers.length})
                      </button>
                    </div>
                  </div>

                  {opsTab === 'requests' ? (
                    <>
                      <RequestForm editing={editing} onSubmit={saveRequest} onCancel={() => setEditing(null)} />
                      <RequestList requests={requests} drivers={drivers} onEdit={setEditing} onDelete={deleteRequest} onComplete={completeTrip} />
                    </>
                  ) : (
                    <DriverList drivers={drivers} onSave={saveDriver} onDelete={deleteDriver} />
                  )}
                </section>
              </div>
            </div>
          </main>
        </>
      )}

      <Toast toast={toast} onClose={closeToast} />
    </div>
  )
}
