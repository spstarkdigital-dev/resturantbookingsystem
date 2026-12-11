export type TableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning'
export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'seated'
  | 'completed'
  | 'cancelled'
  | 'no_show'
export type SeatingPreference = 'any' | 'window' | 'booth' | 'patio' | 'quiet'
export type WaitlistStatus = 'waiting' | 'notified' | 'seated' | 'left'
export type BookingSource = 'staff' | 'customer'

export interface Table {
  id: string
  name: string
  capacity: number
  x: number
  y: number
  shape: 'round' | 'square' | 'rect'
  status: TableStatus
  zone: SeatingPreference
}

export interface Reservation {
  id: string
  customerName: string
  phone: string
  date: string
  time: string
  guests: number
  status: ReservationStatus
  tableId: string | null
  notes: string
  preference: SeatingPreference
  createdAt: string
  source: BookingSource
}

export interface WaitlistEntry {
  id: string
  customerName: string
  phone: string
  guests: number
  status: WaitlistStatus
  quotedMinutes: number
  joinedAt: string
  tableId: string | null
  notes: string
}

export interface RestaurantSettings {
  id?: string
  name: string
  diningMinutes: number
  cleaningBufferMinutes: number
  openTime: string
  closeTime: string
}

export interface AppState {
  tables: Table[]
  reservations: Reservation[]
  waitlist: WaitlistEntry[]
  activity: ActivityItem[]
  settings: RestaurantSettings
}

export interface ActivityItem {
  id: string
  message: string
  at: string
  type: 'info' | 'success' | 'warning'
}

export interface ReservationInput {
  customerName: string
  phone: string
  date: string
  time: string
  guests: number
  notes?: string
  preference?: SeatingPreference
  tableId?: string | null
  status?: ReservationStatus
  source?: BookingSource
}

export interface AllocationResult {
  ok: boolean
  table: Table | null
  reason: string
  candidates: Table[]
}

export interface DashboardStats {
  todayTotal: number
  available: number
  occupied: number
  reserved: number
  cleaning: number
  dining: number
  waiting: number
  covers: number
  confirmed: number
  completed: number
  cancelled: number
}
