// The city is a GRID x GRID board of zones, indexed 0..35. Distance = Manhattan (city blocks).
export const GRID = 6
export const ARENA = 14 // zone C3: where the "concert ends" demand spike happens
export const ZONES = Array.from({ length: GRID * GRID }, (_, z) => z)

export const xy = (z) => ({ x: z % GRID, y: Math.floor(z / GRID) })
export const zoneLabel = (z) => 'ABCDEF'[xy(z).x] + (xy(z).y + 1)
export const dist = (a, b) => Math.abs(xy(a).x - xy(b).x) + Math.abs(xy(a).y - xy(b).y)
export const avgPickup = (list) => (list.length ? list.reduce((s, a) => s + a.dist, 0) / list.length : 0)

// NAIVE: requests are handled one at a time, each grabbing the closest driver left.
export function naiveAssign(requests, drivers) {
  const free = [...drivers]
  const out = []
  for (const r of requests) {
    if (!free.length) break
    let best = 0
    free.forEach((d, i) => { if (dist(d.zone, r.zone) < dist(free[best].zone, r.zone)) best = i })
    const [d] = free.splice(best, 1)
    out.push({ reqId: r.id, driverId: d.id, dist: dist(d.zone, r.zone) })
  }
  return out
}

// SMART: look at the whole batch at once.
// 1) group nearby requests into batches, 2) match globally shortest pairs first,
// 3) 2-opt pass: swap drivers between two rides whenever that lowers total pickup distance.
export function smartAssign(requests, drivers) {
  const pairs = []
  requests.forEach((r) => drivers.forEach((d) => pairs.push({ r, d, dist: dist(d.zone, r.zone) })))
  pairs.sort((a, b) => a.dist - b.dist)
  const usedR = new Set(), usedD = new Set(), out = []
  for (const p of pairs) {
    if (usedR.has(p.r.id) || usedD.has(p.d.id)) continue
    usedR.add(p.r.id); usedD.add(p.d.id)
    out.push({ req: p.r, drv: p.d })
  }
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const now = dist(out[i].drv.zone, out[i].req.zone) + dist(out[j].drv.zone, out[j].req.zone)
      const swapped = dist(out[j].drv.zone, out[i].req.zone) + dist(out[i].drv.zone, out[j].req.zone)
      if (swapped < now) { [out[i].drv, out[j].drv] = [out[j].drv, out[i].drv]; improved = true }
    }
  }
  const batch = batchIds(requests)
  return out.map(({ req, drv }) => ({
    reqId: req.id, driverId: drv.id, dist: dist(drv.zone, req.zone), batch: batch[req.id],
  }))
}

// Union-find: requests within 1 block of each other share a batch id.
function batchIds(requests) {
  const parent = requests.map((_, i) => i)
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  requests.forEach((a, i) => requests.forEach((b, j) => {
    if (i < j && dist(a.zone, b.zone) <= 1) parent[find(i)] = find(j)
  }))
  const ids = {}
  requests.forEach((r, i) => { ids[r.id] = find(i) + 1 })
  return ids
}
