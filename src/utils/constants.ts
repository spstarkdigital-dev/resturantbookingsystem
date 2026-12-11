/** Default dining duration in minutes (table held for this long from reservation start) */
export const DINING_MINUTES = 60

/** Cleaning / turnaround buffer after dining ends */
export const CLEANING_BUFFER_MINUTES = 0

/** Total hold = dining + buffer → 6:00 booking frees table at 7:00 */
export const HOLD_MINUTES = DINING_MINUTES + CLEANING_BUFFER_MINUTES

export function holdFromSettings(settings?: {
  diningMinutes?: number
  cleaningBufferMinutes?: number
} | null): number {
  const dining = settings?.diningMinutes ?? DINING_MINUTES
  const buffer = settings?.cleaningBufferMinutes ?? CLEANING_BUFFER_MINUTES
  return dining + buffer
}

export const STORAGE_KEY = 'seatflow_data_v2'

export const DEFAULT_OPEN_TIME = '11:00'
export const DEFAULT_CLOSE_TIME = '22:00'
export const SLOT_INTERVAL_MINUTES = 30
