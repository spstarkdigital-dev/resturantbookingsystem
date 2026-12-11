export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`.toUpperCase()
}

export function reservationCode(): string {
  const part = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SF-${Date.now().toString(36).toUpperCase().slice(-4)}${part}`
}
