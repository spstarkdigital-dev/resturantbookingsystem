/** "HH:mm" (24h) → minutes from midnight */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** minutes → "HH:mm" */
export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60) % 24
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Display 24h "HH:mm" as 12-hour e.g. "7:30 PM" */
export function formatTime12h(time24: string): string {
  if (!time24) return ''
  const [hs, ms] = time24.split(':')
  let h = Number(hs)
  const m = Number(ms) || 0
  const suffix = h >= 12 ? 'PM' : 'AM'
  h = h % 12
  if (h === 0) h = 12
  return `${h}:${String(m).padStart(2, '0')} ${suffix}`
}

export function isWithinHours(time24: string, openTime: string, closeTime: string): boolean {
  const t = toMinutes(time24)
  const open = toMinutes(openTime)
  const close = toMinutes(closeTime)
  return t >= open && t < close
}

/**
 * Build 30-min slots from open (inclusive) until the last start strictly before close.
 */
export function buildTimeSlots(
  openTime: string,
  closeTime: string,
  intervalMinutes = 30,
): string[] {
  const open = toMinutes(openTime)
  const close = toMinutes(closeTime)
  if (close <= open) return []
  const slots: string[] = []
  for (let t = open; t < close; t += intervalMinutes) {
    slots.push(fromMinutes(t))
  }
  return slots
}

/** Drop past slots when booking for today */
export function filterFutureSlots(slots: string[], date: string, now = new Date()): string[] {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  if (date !== today) return slots
  const nowMins = now.getHours() * 60 + now.getMinutes()
  return slots.filter((s) => toMinutes(s) > nowMins)
}
