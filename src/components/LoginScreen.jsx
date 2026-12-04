import { useState } from 'react'

const PRESETS = [
  {
    role: 'rider',
    label: 'Rider',
    name: 'Aarav Mehta',
    email: 'rider@cityride.app',
    desc: 'Book a ride with stabilized surge pricing and live driver tracking.'
  },
  {
    role: 'driver',
    label: 'Driver',
    name: 'Priya Nair',
    email: 'driver@cityride.app',
    desc: 'Manage availability, view batched pickups, and complete trips.'
  },
  {
    role: 'dispatcher',
    label: 'Dispatcher (Ops)',
    name: 'Kishan Ops',
    email: 'ops@cityride.app',
    desc: 'Full control room: Naive vs. 2-opt benchmark, spikes & fleet ops.'
  }
]

export default function LoginScreen({ onLogin, theme, onToggleTheme }) {
  const [role, setRole] = useState('rider')
  const [name, setName] = useState('Aarav Mehta')
  const [email, setEmail] = useState('rider@cityride.app')
  const [password, setPassword] = useState('demo1234')
  const [error, setError] = useState('')

  const selectPreset = (preset) => {
    setRole(preset.role)
    setName(preset.name)
    setEmail(preset.email)
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (name.trim().length < 2) return setError('Please enter your name (at least 2 characters).')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid email address.')
    if (password.length < 4) return setError('Password must be at least 4 characters.')
    setError('')
    onLogin({ name: name.trim(), email: email.trim(), role })
  }

  return (
    <div className="auth-shell">
      <div className="auth-topbar">
        <div className="brand-block">
          <div className="brand-badge" aria-hidden="true">DE</div>
          <div>
            <strong>Dispatch Engine</strong>
            <span className="muted small-text" style={{ display: 'block' }}>Urban Mobility &amp; Surge Control</span>
          </div>
        </div>
        <button type="button" className="btn theme-btn" onClick={onToggleTheme}>
          {theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
      </div>

      <div className="auth-grid">
        <div className="auth-pitch">
          <span className="mono-chip">REPO 1 · SMART URBAN MOBILITY</span>
          <h1>Rides that arrive faster, without surge shock.</h1>
          <p className="muted">
            Sign in as a <strong>Rider</strong> to book a trip with EMA-stabilized pricing, as a <strong>Driver</strong> to accept batched pickups, or as a <strong>Dispatcher</strong> to inspect the live 2-opt vs. Naive benchmark.
          </p>

          <div className="role-cards" role="radiogroup" aria-label="Choose account role">
            {PRESETS.map((p) => (
              <button
                key={p.role}
                type="button"
                className={`role-card ${role === p.role ? 'is-active' : ''}`}
                onClick={() => selectPreset(p)}
              >
                <div className="role-card-top">
                  <strong>{p.label}</strong>
                  <span className="mono-chip">{p.email}</span>
                </div>
                <span className="muted small-text">{p.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <form className="panel auth-form" onSubmit={handleSubmit} noValidate>
          <h2>Sign in to {PRESETS.find((p) => p.role === role)?.label}</h2>
          <p className="muted small-text">Use the pre-filled demo credentials or enter your own details.</p>

          <label>
            Full Name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              required
            />
          </label>

          <label>
            Email Address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" className="btn primary auth-submit">
            Continue as {PRESETS.find((p) => p.role === role)?.label} →
          </button>
        </form>
      </div>
    </div>
  )
}
