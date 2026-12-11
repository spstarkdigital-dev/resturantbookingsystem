import type { RestaurantTable } from '../tables/table.entity'
import type { Reservation } from '../reservations/reservation.entity'
import type { SeatingZone } from '../tables/table.entity'

export const HOLDING: Reservation['status'][] = ['pending', 'confirmed', 'seated']

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function windowFor(date: string, time: string, holdMinutes: number) {
  const start = toMinutes(time)
  return { date, start, end: start + holdMinutes }
}

export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd
}

export function isTableFreeAt(
  tableId: string,
  date: string,
  time: string,
  reservations: Reservation[],
  holdMinutes: number,
  excludeId?: string | null,
): boolean {
  const { start, end } = windowFor(date, time, holdMinutes)
  return !reservations
    .filter((r) => HOLDING.includes(r.status) && r.tableId && r.id !== excludeId)
    .some((r) => {
      if (r.tableId !== tableId || r.date !== date) return false
      const other = windowFor(r.date, r.time, holdMinutes)
      return rangesOverlap(start, end, other.start, other.end)
    })
}

function preferenceScore(table: RestaurantTable, preference: SeatingZone): number {
  if (preference === 'any') return 0
  if (table.zone === preference) return -10
  return 5
}

export function allocateTable(
  tables: RestaurantTable[],
  reservations: Reservation[],
  guests: number,
  date: string,
  time: string,
  holdMinutes: number,
  preference: SeatingZone = 'any',
  excludeId?: string | null,
): { ok: boolean; table: RestaurantTable | null; reason: string } {
  if (!guests || guests < 1) {
    return { ok: false, table: null, reason: 'Guest count must be at least 1.' }
  }

  const capacityOk = tables.filter((t) => t.capacity >= guests)
  if (capacityOk.length === 0) {
    return {
      ok: false,
      table: null,
      reason: `No table seats ${guests} guests.`,
    }
  }

  const free = capacityOk.filter((t) =>
    isTableFreeAt(t.id, date, time, reservations, holdMinutes, excludeId),
  )
  if (free.length === 0) {
    return {
      ok: false,
      table: null,
      reason: `All suitable tables are booked for overlapping slots (${holdMinutes}-minute hold).`,
    }
  }

  const floorReady = free.filter((t) => t.status !== 'cleaning' && t.status !== 'occupied')
  const pool = floorReady.length > 0 ? floorReady : free
  const ranked = [...pool].sort((a, b) => {
    const cap = a.capacity - b.capacity
    if (cap !== 0) return cap
    return preferenceScore(a, preference) - preferenceScore(b, preference)
  })

  const table = ranked[0]
  const waste = table.capacity - guests
  return {
    ok: true,
    table,
    reason: `Assigned ${table.name} (${table.capacity} seats) — smallest suitable with ${waste} unused seat(s).`,
  }
}

export function reservationCode(): string {
  const part = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SF-${Date.now().toString(36).toUpperCase().slice(-4)}${part}`
}
