import { useState } from 'react'
import { ZONES, zoneLabel } from '../lib/dispatch'

// Driver fleet: add, edit, delete, search and filter. The form is inline to keep the file count small.
export default function DriverList({ drivers, onSave, onDelete }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [zone, setZone] = useState(0)
  const [error, setError] = useState('')

  const reset = () => { setEditingId(null); setName(''); setZone(0); setError('') }
  const startEdit = (d) => { setEditingId(d.id); setName(d.name); setZone(d.zone); setError('') }
  const submit = (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (clean.length < 2) return setError('Driver name must be at least 2 characters.')
    if (drivers.some((d) => d.id !== editingId && d.name.toLowerCase() === clean.toLowerCase()))
      return setError('A driver with this name already exists.')
    onSave({ name: clean, zone: Number(zone) }, editingId)
    reset()
  }
  const shown = drivers.filter((d) =>
    (status === 'all' || d.status === status) && d.name.toLowerCase().includes(query.toLowerCase().trim()))

  return (
    <div>
      <form className="form" onSubmit={submit} noValidate>
        <label>Driver name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amara Okafor" aria-invalid={!!error} />
        </label>
        <label>Current zone
          <select value={zone} onChange={(e) => setZone(e.target.value)}>
            {ZONES.map((z) => <option key={z} value={z}>{zoneLabel(z)}</option>)}
          </select>
        </label>
        <div className="row">
          <button className="btn primary" type="submit">{editingId ? 'Save driver' : 'Add driver'}</button>
          {editingId && <button className="btn" type="button" onClick={reset}>Cancel</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      <div className="row filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search drivers" aria-label="Search drivers" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter drivers by status">
          <option value="all">All</option><option value="available">Available</option><option value="busy">Busy</option>
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="empty">{drivers.length === 0 ? 'No drivers in the fleet. Add one above.' : 'No drivers match your search.'}</p>
      ) : (
        <ul className="list">
          {shown.map((d) => (
            <li key={d.id}>
              <div><strong>{d.name}</strong><div className="muted small-text">Zone {zoneLabel(d.zone)}</div></div>
              <span className={`badge ${d.status}`}>{d.status}</span>
              <div className="row">
                <button className="btn small" onClick={() => startEdit(d)}>Edit</button>
                <button className="btn small danger" onClick={() => onDelete(d)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
