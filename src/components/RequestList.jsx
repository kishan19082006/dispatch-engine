import { useState } from 'react'
import { zoneLabel } from '../lib/dispatch'

// Searchable, filterable list of ride requests with edit / delete / complete actions.
export default function RequestList({ requests, drivers, onEdit, onDelete, onComplete }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const driverName = (id) => drivers.find((d) => d.id === id)?.name ?? 'unknown'
  const shown = requests.filter((r) =>
    (status === 'all' || r.status === status) && r.rider.toLowerCase().includes(query.toLowerCase().trim()))
  return (
    <div>
      <div className="row filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search riders" aria-label="Search riders" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All</option><option value="waiting">Waiting</option>
          <option value="matched">Matched</option><option value="done">Completed</option>
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="empty">{requests.length === 0 ? 'No ride requests yet. Add one above.' : 'No requests match your search.'}</p>
      ) : (
        <ul className="list">
          {shown.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{r.rider}</strong>
                <div className="muted small-text">
                  Pickup {zoneLabel(r.zone)}
                  {r.status !== 'waiting' && ` · driver ${driverName(r.driverId)}`}
                  {r.status === 'matched' && ` · ${r.pickupDist} zones away`}
                </div>
              </div>
              <span className={`badge ${r.status}`}>{r.status}</span>
              <div className="row">
                {r.status === 'waiting' && <button className="btn small" onClick={() => onEdit(r)}>Edit</button>}
                {r.status === 'matched' && <button className="btn small" onClick={() => onComplete(r)}>Complete</button>}
                <button className="btn small danger" onClick={() => onDelete(r)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
