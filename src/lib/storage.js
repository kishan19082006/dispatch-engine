import { useEffect, useState } from 'react'

// useState that mirrors its value to localStorage so data survives a refresh.
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : initial
    } catch {
      return initial // corrupted or blocked storage: fall back to seed data
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full/blocked */ }
  }, [key, value])
  return [value, setValue]
}
