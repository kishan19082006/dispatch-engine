import { ZONES, dist } from './dispatch.js'

const MAX_SURGE = 3
const MAX_STEP = 0.15 // smart pricing may move at most 0.15x per tick
const ALPHA = 0.35    // EMA weight: how much of the gap to the target we close each tick
const round2 = (n) => Math.round(n * 100) / 100
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

// Weighted count: items in the zone count 1, items on adjacent zones count 0.5.
const nearby = (items, z) =>
  items.reduce((s, it) => s + (it.zone === z ? 1 : dist(it.zone, z) === 1 ? 0.5 : 0), 0)

// Raw "instant" price a zone would get from the current demand/supply imbalance.
export const targetSurge = (demand, supply) => clamp(1 + 0.6 * (demand - supply), 1, MAX_SURGE)

// One pricing tick. Both strategies see the SAME noisy demand (arrivals/cancellations of +-2),
// so the comparison is fair. Naive copies the raw target; smart smooths it with EMA + a step cap.
export function tickSurge(state, waiting, freeDrivers) {
  const naive = [], smart = []
  ZONES.forEach((z) => {
    const base = nearby(waiting, z)
    const demand = base > 0 ? Math.max(0, base + Math.round(Math.random() * 4 - 2)) : 0
    const target = targetSurge(demand, nearby(freeDrivers, z))
    naive[z] = round2(target)
    const step = clamp(ALPHA * (target - state.smart[z]), -MAX_STEP, MAX_STEP)
    smart[z] = round2(clamp(state.smart[z] + step, 1, MAX_SURGE))
  })
  const push = (h, v) => [...h, v].slice(-30)
  return {
    naive, smart,
    hist: { naive: push(state.hist.naive, Math.max(...naive)), smart: push(state.hist.smart, Math.max(...smart)) },
  }
}

// Average absolute price change per tick: lower = more stable for drivers and riders.
export function swing(series) {
  if (series.length < 2) return 0
  let total = 0
  for (let i = 1; i < series.length; i++) total += Math.abs(series[i] - series[i - 1])
  return total / (series.length - 1)
}
