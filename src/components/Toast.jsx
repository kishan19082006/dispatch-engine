import { useEffect } from 'react'

// Auto-dismissing feedback message. `type` is 'ok' | 'warn' | 'error'.
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onClose, 2800)
    return () => clearTimeout(t)
  }, [toast, onClose])
  if (!toast) return null
  return <div className={`toast ${toast.type}`} role="status">{toast.msg}</div>
}
