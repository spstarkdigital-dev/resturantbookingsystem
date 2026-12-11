import { format } from 'date-fns'
import type { Reservation, Table, TableStatus } from '../types'

export function syncTableStatuses(tables: Table[], reservations: Reservation[]): Table[] {
  const today = format(new Date(), 'yyyy-MM-dd')
  const seated = new Set(
    reservations.filter((r) => r.status === 'seated' && r.date === today && r.tableId).map((r) => r.tableId as string)
  )
  const reserved = new Set(
    reservations
      .filter((r) => (r.status === 'confirmed' || r.status === 'pending') && r.date === today && r.tableId)
      .map((r) => r.tableId as string)
  )

  return tables.map((t) => {
    if (t.status === 'cleaning') return t
    if (seated.has(t.id)) return { ...t, status: 'occupied' as TableStatus }
    if (reserved.has(t.id)) return { ...t, status: 'reserved' as TableStatus }
    if (t.status === 'occupied' || t.status === 'reserved') return { ...t, status: 'available' as TableStatus }
    return t
  })
}

export function setTableStatus(tables: Table[], tableId: string, status: TableStatus): Table[] {
  return tables.map((t) => (t.id === tableId ? { ...t, status } : t))
}

export function getTableGuest(
  tableId: string,
  reservations: Reservation[],
  date = format(new Date(), 'yyyy-MM-dd')
): Reservation | undefined {
  return reservations.find(
    (r) =>
      r.tableId === tableId &&
      r.date === date &&
      (r.status === 'seated' || r.status === 'confirmed' || r.status === 'pending')
  )
}
