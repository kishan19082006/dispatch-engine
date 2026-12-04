import { ZONES } from '../lib/dispatch.js'

// Zone index = column + row * 6  (A1 = 0, F1 = 5, A2 = 6 ...)
export const SEED_DRIVERS = [
  { id: 'd1', name: 'Amara Okafor', zone: 0, status: 'available' },
  { id: 'd2', name: 'Luis Ramirez', zone: 8, status: 'available' },
  { id: 'd3', name: 'Priya Nair', zone: 13, status: 'available' },
  { id: 'd4', name: 'Tom Becker', zone: 20, status: 'available' },
  { id: 'd5', name: 'Yuki Tanaka', zone: 25, status: 'available' },
  { id: 'd6', name: 'Sara Haddad', zone: 29, status: 'available' },
  { id: 'd7', name: 'Mateo Silva', zone: 33, status: 'available' },
  { id: 'd8', name: 'Grace Mwangi', zone: 5, status: 'available' },
  { id: 'd9', name: 'Ivan Petrov', zone: 16, status: 'busy' },
]

export const SEED_REQUESTS = [
  { id: 'r1', rider: 'Nina Cole', zone: 14, status: 'waiting', driverId: null, pickupDist: null },
  { id: 'r2', rider: 'Omar Said', zone: 15, status: 'waiting', driverId: null, pickupDist: null },
  { id: 'r3', rider: 'Hannah Lee', zone: 9, status: 'waiting', driverId: null, pickupDist: null },
  { id: 'r4', rider: 'Diego Cruz', zone: 27, status: 'waiting', driverId: null, pickupDist: null },
  { id: 'r5', rider: 'Mei Chen', zone: 2, status: 'waiting', driverId: null, pickupDist: null },
  { id: 'r6', rider: 'Ben Walker', zone: 16, status: 'matched', driverId: 'd9', pickupDist: 0 },
]

const flat = () => ZONES.map(() => 1)
export const SEED_SURGE = { naive: flat(), smart: flat(), hist: { naive: [1], smart: [1] } }
