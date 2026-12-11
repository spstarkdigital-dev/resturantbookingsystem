import { format, isBefore, parseISO, startOfDay } from 'date-fns'
import type {
  ActivityItem,
  AppState,
  DashboardStats,
  Reservation,
  ReservationInput,
  ReservationStatus,
  WaitlistEntry,
} from '../types'
import { reservationCode, uid } from '../utils/id'
import { allocateTable, isTableFreeAt } from './allocationService'
import { holdFromSettings } from '../utils/constants'
import { setTableStatus, syncTableStatuses } from './tableService'

function activity(message: string, type: ActivityItem['type'] = 'info'): ActivityItem {
  return { id: uid('act'), message, at: new Date().toISOString(), type }
}

export function computeStats(state: AppState): DashboardStats {
  const today = format(new Date(), 'yyyy-MM-dd')
  const todayRes = state.reservations.filter((r) => r.date === today)
  return {
    todayTotal: todayRes.filter((r) => r.status !== 'cancelled').length,
    available: state.tables.filter((t) => t.status === 'available').length,
    occupied: state.tables.filter((t) => t.status === 'occupied').length,
    reserved: state.tables.filter((t) => t.status === 'reserved').length,
    cleaning: state.tables.filter((t) => t.status === 'cleaning').length,
    dining: todayRes.filter((r) => r.status === 'seated').length,
    waiting: state.waitlist.filter((w) => w.status === 'waiting').length,
    covers: todayRes
      .filter((r) => !['cancelled', 'no_show'].includes(r.status))
      .reduce((s, r) => s + r.guests, 0),
    confirmed: todayRes.filter((r) => r.status === 'confirmed' || r.status === 'pending').length,
    completed: todayRes.filter((r) => r.status === 'completed').length,
    cancelled: todayRes.filter((r) => r.status === 'cancelled').length,
  }
}

export function validateReservationInput(
  input: ReservationInput,
  options?: { allowPast?: boolean }
): string | null {
  if (!input.customerName.trim()) return 'Customer name is required.'
  {
    const digits = input.phone.replace(/\D/g, '')
    if (!input.phone.trim()) return 'Phone number is required.'
    if (digits.length !== 10) return 'Phone number must be exactly 10 digits.'
  }
  if (!input.date) return 'Date is required.'
  if (!input.time) return 'Time is required.'
  const guests = Number(input.guests)
  if (!guests || guests < 1 || guests > 20) return 'Guest count must be between 1 and 20.'
  if (!options?.allowPast) {
    const day = startOfDay(parseISO(input.date))
    if (isBefore(day, startOfDay(new Date()))) return 'Cannot book a date in the past.'
  }
  return null
}

export function createReservation(
  state: AppState,
  input: ReservationInput
): { state: AppState; reservation?: Reservation; error?: string; reason?: string } {
  const error = validateReservationInput(input)
  if (error) return { state, error }

  const preference = input.preference || 'any'
  let tableId = input.tableId || null

  const hold = holdFromSettings(state.settings)

  if (tableId) {
    const table = state.tables.find((t) => t.id === tableId)
    if (!table) return { state, error: 'Selected table not found.' }
    if (table.capacity < Number(input.guests)) {
      return { state, error: `${table.name} only seats ${table.capacity}.` }
    }
    if (!isTableFreeAt(tableId, input.date, input.time, state.reservations, null, hold)) {
      return { state, error: 'Selected table has an overlapping reservation.' }
    }
  } else {
    const alloc = allocateTable(
      state.tables,
      state.reservations,
      Number(input.guests),
      input.date,
      input.time,
      preference,
      null,
      hold,
    )
    if (!alloc.ok || !alloc.table) return { state, error: alloc.reason, reason: alloc.reason }
    tableId = alloc.table.id
  }

  const reservation: Reservation = {
    id: reservationCode(),
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    date: input.date,
    time: input.time,
    guests: Number(input.guests),
    status: input.status || 'confirmed',
    tableId,
    notes: input.notes?.trim() || '',
    preference,
    createdAt: new Date().toISOString(),
    source: input.source || 'staff',
  }

  const reservations = [...state.reservations, reservation]
  const tables = syncTableStatuses(state.tables, reservations)
  const act = activity(
    `Reservation ${reservation.id} created for ${reservation.customerName} (${reservation.guests} guests)`,
    'success'
  )

  return {
    state: {
      ...state,
      reservations,
      tables,
      activity: [act, ...state.activity].slice(0, 40),
    },
    reservation,
    reason: `Booked ${tables.find((t) => t.id === tableId)?.name}`,
  }
}

export function updateReservation(
  state: AppState,
  id: string,
  input: ReservationInput
): { state: AppState; error?: string } {
  const existing = state.reservations.find((r) => r.id === id)
  if (!existing) return { state, error: 'Reservation not found.' }

  const error = validateReservationInput(input, { allowPast: true })
  if (error) return { state, error }

  const preference = input.preference || existing.preference
  const status = input.status || existing.status
  let tableId = status === 'cancelled' || status === 'no_show' ? null : input.tableId ?? existing.tableId

  const hold = holdFromSettings(state.settings)

  if (tableId && status !== 'cancelled' && status !== 'no_show') {
    if (!isTableFreeAt(tableId, input.date, input.time, state.reservations, id, hold)) {
      const alloc = allocateTable(
        state.tables,
        state.reservations,
        Number(input.guests),
        input.date,
        input.time,
        preference,
        id,
        hold,
      )
      if (!alloc.ok || !alloc.table) return { state, error: alloc.reason }
      tableId = alloc.table.id
    }
  } else if (!tableId && status !== 'cancelled' && status !== 'no_show') {
    const alloc = allocateTable(
      state.tables,
      state.reservations,
      Number(input.guests),
      input.date,
      input.time,
      preference,
      id,
      hold,
    )
    if (!alloc.ok || !alloc.table) return { state, error: alloc.reason }
    tableId = alloc.table.id
  }

  const reservations = state.reservations.map((r) =>
    r.id === id
      ? {
          ...r,
          customerName: input.customerName.trim(),
          phone: input.phone.trim(),
          date: input.date,
          time: input.time,
          guests: Number(input.guests),
          notes: input.notes?.trim() || '',
          preference,
          status,
          tableId,
        }
      : r
  )

  return {
    state: {
      ...state,
      reservations,
      tables: syncTableStatuses(state.tables, reservations),
      activity: [
        activity(`Reservation ${id} updated`, 'info'),
        ...state.activity,
      ].slice(0, 40),
    },
  }
}

export function setReservationStatus(
  state: AppState,
  id: string,
  status: ReservationStatus
): { state: AppState; error?: string } {
  const existing = state.reservations.find((r) => r.id === id)
  if (!existing) return { state, error: 'Reservation not found.' }

  let tables = [...state.tables]
  const reservations = state.reservations.map((r) => {
    if (r.id !== id) return r
    const next = { ...r, status }
    if (status === 'cancelled' || status === 'no_show') next.tableId = null
    return next
  })

  if (existing.tableId) {
    if (status === 'seated') tables = setTableStatus(tables, existing.tableId, 'occupied')
    if (status === 'completed') tables = setTableStatus(tables, existing.tableId, 'cleaning')
    if (status === 'cancelled' || status === 'no_show') {
      tables = tables.map((t) =>
        t.id === existing.tableId && (t.status === 'reserved' || t.status === 'occupied')
          ? { ...t, status: 'available' as const }
          : t
      )
    }
  }

  return {
    state: {
      ...state,
      reservations,
      tables: syncTableStatuses(tables, reservations),
      activity: [
        activity(`Reservation ${id} marked ${status.replace('_', ' ')}`, status === 'cancelled' ? 'warning' : 'success'),
        ...state.activity,
      ].slice(0, 40),
    },
  }
}

export function addWaitlist(
  state: AppState,
  input: Omit<WaitlistEntry, 'id' | 'status' | 'joinedAt' | 'tableId'>
): AppState {
  const entry: WaitlistEntry = {
    id: uid('W'),
    customerName: input.customerName.trim(),
    phone: input.phone.trim(),
    guests: Number(input.guests),
    quotedMinutes: Number(input.quotedMinutes) || 20,
    notes: input.notes?.trim() || '',
    status: 'waiting',
    joinedAt: new Date().toISOString(),
    tableId: null,
  }
  return {
    ...state,
    waitlist: [...state.waitlist, entry],
    activity: [activity(`${entry.customerName} added to waitlist`, 'info'), ...state.activity].slice(0, 40),
  }
}

export function assignWaitlist(state: AppState, waitId: string): { state: AppState; error?: string } {
  const entry = state.waitlist.find((w) => w.id === waitId)
  if (!entry) return { state, error: 'Waitlist entry not found.' }

  const now = new Date()
  const date = format(now, 'yyyy-MM-dd')
  const time = format(now, 'HH:mm')
  const hold = holdFromSettings(state.settings)
  const alloc = allocateTable(state.tables, state.reservations, entry.guests, date, time, 'any', null, hold)
  if (!alloc.ok || !alloc.table) return { state, error: alloc.reason }

  const reservation: Reservation = {
    id: reservationCode(),
    customerName: entry.customerName,
    phone: entry.phone,
    date,
    time,
    guests: entry.guests,
    status: 'seated',
    tableId: alloc.table.id,
    notes: entry.notes || 'Walk-in from waitlist',
    preference: 'any',
    createdAt: new Date().toISOString(),
    source: 'staff',
  }

  const reservations = [...state.reservations, reservation]
  const waitlist = state.waitlist.map((w) =>
    w.id === waitId ? { ...w, status: 'seated' as const, tableId: alloc.table!.id } : w
  )
  let tables = setTableStatus(state.tables, alloc.table.id, 'occupied')
  tables = syncTableStatuses(tables, reservations)

  return {
    state: {
      ...state,
      reservations,
      waitlist,
      tables,
      activity: [
        activity(`Seated ${entry.customerName} at ${alloc.table.name} from waitlist`, 'success'),
        ...state.activity,
      ].slice(0, 40),
    },
  }
}

export function removeWaitlist(state: AppState, waitId: string): AppState {
  return {
    ...state,
    waitlist: state.waitlist.filter((w) => w.id !== waitId),
    activity: [activity('Removed guest from waitlist', 'warning'), ...state.activity].slice(0, 40),
  }
}

export function trendData(reservations: Reservation[]): { day: string; bookings: number; covers: number }[] {
  const map = new Map<string, { bookings: number; covers: number }>()
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = format(d, 'yyyy-MM-dd')
    map.set(key, { bookings: 0, covers: 0 })
  }
  reservations.forEach((r) => {
    if (!map.has(r.date) || r.status === 'cancelled') return
    const cur = map.get(r.date)!
    cur.bookings += 1
    cur.covers += r.guests
  })
  return [...map.entries()].map(([day, v]) => ({
    day: format(parseISO(day), 'EEE'),
    bookings: v.bookings,
    covers: v.covers,
  }))
}
