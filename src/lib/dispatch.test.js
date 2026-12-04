import test from 'node:test'
import assert from 'node:assert/strict'
import { ARENA, ZONES, avgPickup, naiveAssign, smartAssign } from './dispatch.js'
import { tickSurge } from './surge.js'
import { SEED_DRIVERS, SEED_REQUESTS, SEED_SURGE } from '../data/seed.js'

test('smartAssign achieves equal or lower average pickup distance than naiveAssign on seed data', () => {
  const waiting = SEED_REQUESTS.filter((r) => r.status === 'waiting')
  const free = SEED_DRIVERS.filter((d) => d.status === 'available')
  const naive = naiveAssign(waiting, free)
  const smart = smartAssign(waiting, free)

  assert.equal(smart.length, naive.length)
  assert.ok(avgPickup(smart) <= avgPickup(naive) + 1e-9)
})

test('smartAssign never worsens total pickup distance across 25 randomized batches', () => {
  for (let trial = 0; trial < 25; trial++) {
    const drivers = Array.from({ length: 8 }, (_, i) => ({
      id: `d${i}`,
      name: `Driver ${i}`,
      zone: (trial * 7 + i * 5) % ZONES.length,
      status: 'available'
    }))
    const requests = Array.from({ length: 8 }, (_, i) => ({
      id: `r${i}`,
      rider: `Rider ${i}`,
      zone: (trial * 11 + i * 3) % ZONES.length,
      status: 'waiting'
    }))
    const naive = naiveAssign(requests, drivers)
    const smart = smartAssign(requests, drivers)
    assert.ok(avgPickup(smart) <= avgPickup(naive) + 1e-9, `Trial ${trial} failed`)
  }
})

test('smartAssign groups adjacent requests into the same batch', () => {
  const reqs = [
    { id: 'r1', rider: 'A', zone: ARENA, status: 'waiting' },
    { id: 'r2', rider: 'B', zone: ARENA + 1, status: 'waiting' }, // 1 block away
    { id: 'r3', rider: 'C', zone: 0, status: 'waiting' } // far away
  ]
  const drivers = [
    { id: 'd1', name: 'D1', zone: ARENA, status: 'available' },
    { id: 'd2', name: 'D2', zone: ARENA + 1, status: 'available' },
    { id: 'd3', name: 'D3', zone: 0, status: 'available' }
  ]
  const smart = Object.fromEntries(smartAssign(reqs, drivers).map((a) => [a.reqId, a]))
  assert.equal(smart.r1.batch, smart.r2.batch)
  assert.notEqual(smart.r1.batch, smart.r3.batch)
})

test('tickSurge caps smart multiplier movement to +-0.15x per tick and stays within [1, 3]', () => {
  const waiting = Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, zone: ARENA, status: 'waiting' }))
  let state = SEED_SURGE
  for (let step = 0; step < 10; step++) {
    const next = tickSurge(state, waiting, [])
    for (const z of ZONES) {
      const delta = Math.abs(next.smart[z] - state.smart[z])
      assert.ok(delta <= 0.1501, `Zone ${z} jumped by ${delta}`)
      assert.ok(next.smart[z] >= 1 && next.smart[z] <= 3)
    }
    state = next
  }
})
