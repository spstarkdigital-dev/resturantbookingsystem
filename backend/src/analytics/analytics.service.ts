import { BadRequestException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Between, Repository } from 'typeorm'
import { Reservation } from '../reservations/reservation.entity'

export type AnalyticsRange = 'day' | 'week' | 'month' | 'year' | 'custom'

export type AnalyticsQuery = {
  range?: string
  from?: string
  to?: string
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function toYmd(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parseYmd(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw new BadRequestException('Dates must be YYYY-MM-DD')
  }
  const d = new Date(`${s}T12:00:00`)
  if (Number.isNaN(d.getTime())) throw new BadRequestException('Invalid date')
  return d
}

function startOfWeek(d: Date) {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7 // Monday = 0
  x.setDate(x.getDate() - day)
  return x
}

function endOfWeek(d: Date) {
  const x = startOfWeek(d)
  x.setDate(x.getDate() + 6)
  return x
}

function resolveRange(query: AnalyticsQuery): {
  range: AnalyticsRange
  from: string
  to: string
} {
  const today = new Date()
  const range = (query.range || 'day') as AnalyticsRange
  const allowed: AnalyticsRange[] = ['day', 'week', 'month', 'year', 'custom']
  if (!allowed.includes(range)) {
    throw new BadRequestException('range must be day|week|month|year|custom')
  }

  if (range === 'custom') {
    if (!query.from || !query.to) {
      throw new BadRequestException('custom range requires from and to')
    }
    const from = parseYmd(query.from)
    const to = parseYmd(query.to)
    if (from > to) throw new BadRequestException('from must be on or before to')
    return { range, from: toYmd(from), to: toYmd(to) }
  }

  if (range === 'day') {
    const ymd = toYmd(today)
    return { range, from: ymd, to: ymd }
  }
  if (range === 'week') {
    return { range, from: toYmd(startOfWeek(today)), to: toYmd(endOfWeek(today)) }
  }
  if (range === 'month') {
    const from = new Date(today.getFullYear(), today.getMonth(), 1)
    const to = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    return { range, from: toYmd(from), to: toYmd(to) }
  }
  const from = new Date(today.getFullYear(), 0, 1)
  const to = new Date(today.getFullYear(), 11, 31)
  return { range, from: toYmd(from), to: toYmd(to) }
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
  ) {}

  private async rowsInRange(from: string, to: string) {
    return this.reservations.find({
      where: { date: Between(from, to) },
      relations: ['table'],
      order: { date: 'ASC', time: 'ASC' },
    })
  }

  private buildSeries(rows: Reservation[], from: string, to: string, range: AnalyticsRange) {
    if (range === 'year') {
      const months = Array.from({ length: 12 }, (_, i) => {
        const key = `${from.slice(0, 4)}-${pad(i + 1)}`
        return { key, label: key, bookings: 0, guests: 0 }
      })
      const map = new Map(months.map((m) => [m.key, m]))
      for (const r of rows) {
        const key = r.date.slice(0, 7)
        const bucket = map.get(key)
        if (bucket) {
          bucket.bookings += 1
          bucket.guests += r.guests
        }
      }
      return months.map(({ label, bookings, guests }) => ({ label, bookings, guests }))
    }

    const start = parseYmd(from)
    const end = parseYmd(to)
    const days: { label: string; bookings: number; guests: number }[] = []
    const map = new Map<string, { label: string; bookings: number; guests: number }>()
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const label = toYmd(d)
      const item = { label, bookings: 0, guests: 0 }
      days.push(item)
      map.set(label, item)
    }
    for (const r of rows) {
      const bucket = map.get(r.date)
      if (bucket) {
        bucket.bookings += 1
        bucket.guests += r.guests
      }
    }
    return days
  }

  async summarize(query: AnalyticsQuery) {
    const { range, from, to } = resolveRange(query)
    const rows = await this.rowsInRange(from, to)

    const byStatus: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      seated: 0,
      completed: 0,
      cancelled: 0,
      no_show: 0,
    }
    let totalGuests = 0
    for (const r of rows) {
      byStatus[r.status] = (byStatus[r.status] || 0) + 1
      totalGuests += r.guests
    }

    return {
      range,
      from,
      to,
      totalBookings: rows.length,
      totalGuests,
      byStatus,
      series: this.buildSeries(rows, from, to, range),
    }
  }

  async exportCsv(query: AnalyticsQuery) {
    const { range, from, to } = resolveRange(query)
    const rows = await this.rowsInRange(from, to)
    const header = [
      'code',
      'customerName',
      'phone',
      'date',
      'time',
      'guests',
      'status',
      'table',
      'source',
      'preference',
      'notes',
    ]
    const escape = (v: string | number | null | undefined) => {
      const s = String(v ?? '')
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
      return s
    }
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.code,
          r.customerName,
          r.phone,
          r.date,
          r.time,
          r.guests,
          r.status,
          r.table?.name || '',
          r.source,
          r.preference,
          r.notes,
        ]
          .map(escape)
          .join(','),
      ),
    ]
    return {
      filename: `khasbagh-bookings-${range}-${from}_to_${to}.csv`,
      csv: `${lines.join('\n')}\n`,
    }
  }
}
