import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  addDays,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns'
import { CalendarRange, Download, Users } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader'
import StatCard from '../components/common/StatCard'
import { useApp } from '../context/AppContext'
import { api, apiDownload } from '../services/apiClient'
import type { Reservation } from '../types'

type RangeKey = 'day' | 'week' | 'month' | 'year' | 'custom'

type AnalyticsPayload = {
  range: RangeKey
  from: string
  to: string
  totalBookings: number
  totalGuests: number
  byStatus: Record<string, number>
  series: { label: string; bookings: number; guests: number }[]
}

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
  { key: 'custom', label: 'Custom' },
]

function ymd(d: Date) {
  return format(d, 'yyyy-MM-dd')
}

function boundsFor(range: RangeKey, customFrom: string, customTo: string) {
  const today = new Date()
  if (range === 'day') {
    const d = ymd(today)
    return { from: d, to: d }
  }
  if (range === 'week') {
    return {
      from: ymd(startOfWeek(today, { weekStartsOn: 1 })),
      to: ymd(endOfWeek(today, { weekStartsOn: 1 })),
    }
  }
  if (range === 'month') {
    return { from: ymd(startOfMonth(today)), to: ymd(endOfMonth(today)) }
  }
  if (range === 'year') {
    return { from: ymd(startOfYear(today)), to: ymd(endOfYear(today)) }
  }
  return { from: customFrom, to: customTo }
}

function localSummary(
  reservations: Reservation[],
  range: RangeKey,
  from: string,
  to: string,
): AnalyticsPayload {
  const rows = reservations.filter((r) => r.date >= from && r.date <= to)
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

  let series: AnalyticsPayload['series'] = []
  if (range === 'year') {
    const year = from.slice(0, 4)
    series = Array.from({ length: 12 }, (_, i) => {
      const label = `${year}-${String(i + 1).padStart(2, '0')}`
      const bucket = rows.filter((r) => r.date.startsWith(label))
      return {
        label,
        bookings: bucket.length,
        guests: bucket.reduce((s, r) => s + r.guests, 0),
      }
    })
  } else {
    const start = parseISO(from)
    const end = parseISO(to)
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const label = ymd(d)
      const bucket = rows.filter((r) => r.date === label)
      series.push({
        label,
        bookings: bucket.length,
        guests: bucket.reduce((s, r) => s + r.guests, 0),
      })
    }
  }

  return {
    range,
    from,
    to,
    totalBookings: rows.length,
    totalGuests,
    byStatus,
    series,
  }
}

function localCsv(reservations: Reservation[], from: string, to: string) {
  const rows = reservations.filter((r) => r.date >= from && r.date <= to)
  const header = 'code,customerName,phone,date,time,guests,status,table,source,preference,notes'
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = rows.map((r) =>
    [
      (r as Reservation & { code?: string }).code || r.id,
      r.customerName,
      r.phone,
      r.date,
      r.time,
      r.guests,
      r.status,
      '',
      r.source || '',
      r.preference || '',
      r.notes || '',
    ]
      .map(esc)
      .join(','),
  )
  return `${header}\n${lines.join('\n')}\n`
}

export default function Analytics() {
  const { state } = useApp()
  const [range, setRange] = useState<RangeKey>('day')
  const [customFrom, setCustomFrom] = useState(() => ymd(startOfMonth(new Date())))
  const [customTo, setCustomTo] = useState(() => ymd(new Date()))
  const [data, setData] = useState<AnalyticsPayload | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const { from, to } = useMemo(
    () => boundsFor(range, customFrom, customTo),
    [range, customFrom, customTo],
  )

  const queryPath = useMemo(() => {
    const params = new URLSearchParams({ range })
    if (range === 'custom') {
      params.set('from', from)
      params.set('to', to)
    }
    return params.toString()
  }, [range, from, to])

  const load = useCallback(async () => {
    if (range === 'custom' && (!customFrom || !customTo || customFrom > customTo)) {
      setError('Pick a valid custom date range')
      setData(null)
      return
    }
    setLoading(true)
    setError('')
    try {
      const payload = await api<AnalyticsPayload>(`/analytics/bookings?${queryPath}`)
      setData(payload)
    } catch {
      setData(localSummary(state.reservations, range, from, to))
    } finally {
      setLoading(false)
    }
  }, [queryPath, range, customFrom, customTo, from, to, state.reservations])

  useEffect(() => {
    void load()
  }, [load])

  const exportCsv = async () => {
    setExporting(true)
    setError('')
    try {
      await apiDownload(
        `/analytics/bookings/export?${queryPath}`,
        `khasbagh-bookings-${range}-${from}_to_${to}.csv`,
      )
    } catch {
      const csv = localCsv(state.reservations, from, to)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `khasbagh-bookings-${range}-${from}_to_${to}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  const chartData =
    data?.series.map((s) => ({
      ...s,
      day: range === 'year' ? s.label.slice(5) : s.label.slice(5),
    })) || []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Data analyser"
        description="Total bookings by day, week, month, year, or a custom range. Export CSV anytime."
        actions={
          <button type="button" className="btn-secondary" onClick={() => void exportCsv()} disabled={exporting || !data}>
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        }
      />

      <div className="card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {RANGES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                range === key
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="grid gap-3 sm:grid-cols-2 sm:max-w-lg">
            <div>
              <label className="label">From</label>
              <input
                type="date"
                className="input"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="label">To</label>
              <input
                type="date"
                className="input"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
            </div>
          </div>
        )}

        <p className="text-sm text-slate-500">
          Showing <span className="font-medium text-slate-700">{from}</span>
          {from !== to ? (
            <>
              {' '}
              → <span className="font-medium text-slate-700">{to}</span>
            </>
          ) : null}
          {loading ? ' · loading…' : null}
        </p>
        {error ? <p className="error-text">{error}</p> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total bookings"
          value={data?.totalBookings ?? '—'}
          icon={CalendarRange}
          hint={`${data?.from || '—'} → ${data?.to || '—'}`}
        />
        <StatCard
          label="Total guests"
          value={data?.totalGuests ?? '—'}
          icon={Users}
          accent="emerald"
        />
        <StatCard
          label="Confirmed"
          value={data?.byStatus?.confirmed ?? 0}
          accent="amber"
          hint={`Pending ${data?.byStatus?.pending ?? 0}`}
        />
        <StatCard
          label="Completed"
          value={data?.byStatus?.completed ?? 0}
          accent="sky"
          hint={`Cancelled ${data?.byStatus?.cancelled ?? 0}`}
        />
      </div>

      <div className="card overflow-hidden p-5">
        <h2 className="font-display text-base font-semibold text-slate-900">Bookings over period</h2>
        <div className="mt-4 h-56 w-full min-w-0 sm:h-72">
          {chartData.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">No bookings in this range</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} width={28} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                />
                <Bar dataKey="bookings" name="Bookings" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="guests" name="Guests" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card overflow-x-auto p-5">
        <h2 className="font-display text-base font-semibold text-slate-900">Status breakdown</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(data?.byStatus || {}).map(([status, count]) => (
            <div key={status} className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                {status.replace('_', ' ')}
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold tabular-nums text-slate-900">{count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
