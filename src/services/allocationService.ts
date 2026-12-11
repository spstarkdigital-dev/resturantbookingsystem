import type { AllocationResult, Reservation, SeatingPreference, Table } from '../types'
import { HOLD_MINUTES } from '../utils/constants'

const HOLDING: Reservation['status'][] = ['pending', 'confirmed', 'seated']

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function windowFor(date: string, time: string, hold = HOLD_MINUTES) {
  const start = toMinutes(time)
  return { date, start, end: start + hold }
}

export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd
}

export function holdingReservations(reservations: Reservation[], excludeId?: string | null): Reservation[] {
  return reservations.filter((r) => HOLDING.includes(r.status) && r.tableId && r.id !== excludeId)
}

export function isTableFreeAt(
  tableId: string,
  date: string,
  time: string,
  reservations: Reservation[],
  excludeId?: string | null,
  holdMinutes = HOLD_MINUTES,
): boolean {
  const { start, end } = windowFor(date, time, holdMinutes)
  return !holdingReservations(reservations, excludeId).some((r) => {
    if (r.tableId !== tableId || r.date !== date) return false
    const other = windowFor(r.date, r.time, holdMinutes)
    return rangesOverlap(start, end, other.start, other.end)
  })
}

function preferenceScore(table: Table, preference: SeatingPreference): number {
  if (preference === 'any') return 0
  if (table.zone === preference) return -10
  return 5
}

/**
 * Smart allocation: smallest capacity that fits, free for full hold window,
 * prefers matching seating zone, skips occupied/cleaning floor status.
 */
export function allocateTable(
  tables: Table[],
  reservations: Reservation[],
  guests: number,
  date: string,
  time: string,
  preference: SeatingPreference = 'any',
  excludeId?: string | null,
  holdMinutes = HOLD_MINUTES,
): AllocationResult {
  if (!guests || guests < 1) {
    return { ok: false, table: null, reason: 'Guest count must be at least 1.', candidates: [] }
  }

  const capacityOk = tables.filter((t) => t.capacity >= guests)
  if (capacityOk.length === 0) {
    return {
      ok: false,
      table: null,
      reason: `No table seats ${guests} guests. Largest capacity is ${Math.max(...tables.map((t) => t.capacity))}.`,
      candidates: [],
    }
  }

  const free = capacityOk.filter((t) =>
    isTableFreeAt(t.id, date, time, reservations, excludeId, holdMinutes),
  )
  if (free.length === 0) {
    return {
      ok: false,
      table: null,
      reason: `All tables that fit ${guests} guests are booked for overlapping slots (${holdMinutes}-minute hold).`,
      candidates: capacityOk,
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
  const prefNote =
    preference !== 'any' && table.zone === preference
      ? ` Matches ${preference} preference.`
      : preference !== 'any'
        ? ` Closest fit without exact ${preference} zone.`
        : ''

  return {
    ok: true,
    table,
    reason: `Assigned ${table.name} (${table.capacity} seats) — smallest suitable table with ${waste} unused seat${waste === 1 ? '' : 's'}.${prefNote}`,
    candidates: ranked,
  }
}

export function getAvailableTables(
  tables: Table[],
  reservations: Reservation[],
  guests: number,
  date: string,
  time: string,
  excludeId?: string | null,
  holdMinutes = HOLD_MINUTES,
): Table[] {
  return tables
    .filter((t) => t.capacity >= guests)
    .filter((t) => isTableFreeAt(t.id, date, time, reservations, excludeId, holdMinutes))
    .filter((t) => t.status !== 'cleaning' && t.status !== 'occupied')
    .sort((a, b) => a.capacity - b.capacity)
}

export function isSlotAvailable(
  tables: Table[],
  reservations: Reservation[],
  guests: number,
  date: string,
  time: string,
  holdMinutes = HOLD_MINUTES,
): boolean {
  return allocateTable(tables, reservations, guests, date, time, 'any', null, holdMinutes).ok
}
