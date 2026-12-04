import { useEffect, useState } from 'react'
import { ARENA, ZONES, zoneLabel } from '../lib/dispatch'

// Add / edit form for ride requests with inline validation.
export default function RequestForm({ editing, onSubmit, onCancel }) {
  const [rider, setRider] = useState('')
  const [zone, setZone] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => { // load the request being edited into the form
    setRider(editing ? editing.rider : '')
    setZone(editing ? editing.zone : 0)
    setError('')
  }, [editing])

  const submit = (e) => {
    e.preventDefault()
    const name = rider.trim()
    if (name.length < 2) return setError('Rider name must be at least 2 characters.')
    if (name.length > 30) return setError('Rider name must be 30 characters or fewer.')
    onSubmit({ rider: name, zone: Number(zone) })
    setRider(''); setZone(0); setError('')
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>Rider name
        <input value={rider} onChange={(e) => setRider(e.target.value)} placeholder="e.g. Nina Cole" aria-invalid={!!error} />
      </label>
      <label>Pickup zone
        <select value={zone} onChange={(e) => setZone(e.target.value)}>
          {ZONES.map((z) => <option key={z} value={z}>{zoneLabel(z)}{z === ARENA ? ' · Arena' : ''}</option>)}
        </select>
      </label>
      <div className="row">
        <button className="btn primary" type="submit">{editing ? 'Save request' : 'Add request'}</button>
        {editing && <button className="btn" type="button" onClick={onCancel}>Cancel</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  )
}
