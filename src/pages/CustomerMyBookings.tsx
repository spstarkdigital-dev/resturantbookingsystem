import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { CalendarPlus, Clock3, Users } from 'lucide-react'
import PublicShell from '../components/layout/PublicShell'
import { ReservationStatusBadge } from '../components/common/StatusBadge'
import { useApp } from '../context/AppContext'
import { api, getUser } from '../services/apiClient'
import type { Reservation } from '../types'
import { digitsOnly, PHONE_DIGIT_LENGTH } from '../utils/phone'
import { formatTime12h } from '../utils/time'

function phoneKey(phone: string): string {
  return digitsOnly(phone).slice(-PHONE_DIGIT_LENGTH)
}

function formatDateLabel(date: string) {
  try {
    return format(parseISO(date), 'EEE, d MMM yyyy')
  } catch {
    return date
  }
}

export default function CustomerMyBookings() {
  const { state, apiMode } = useApp()
  const user = getUser()
  const [mine, setMine] = useState<Reservation[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const localMine = useMemo(() => {
    if (!user?.phone) return []
    const key = phoneKey(user.phone)
    if (key.length !== PHONE_DIGIT_LENGTH) return []
    return state.reservations
      .filter((r) => phoneKey(r.phone) === key)
      .slice()
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
  }, [state.reservations, user?.phone])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!apiMode) {
        setMine(null)
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const rows = await api<Array<Reservation & { code?: string; table?: { id: string; name: string } | null }>>(
          '/reservations/mine',
        )
        if (cancelled) return
        setMine(
          rows.map((r) => ({
            ...r,
            id: r.code || r.id,
            tableId: r.tableId || r.table?.id || null,
            notes: r.notes || '',
            preference: r.preference || 'any',
            source: r.source || 'customer',
            createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date(r.createdAt).toISOString(),
          })),
        )
        setError('')
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Could not load bookings')
          setMine(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [apiMode, state.reservations.length])

  const bookings = mine ?? localMine

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="customer-fade flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-brand-700">Your visits</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">My bookings</h1>
            <p className="mt-1 text-sm text-slate-500">Everything reserved under your mobile number</p>
          </div>
          <Link to="/book" className="btn-primary">
            <CalendarPlus className="h-4 w-4" />
            New booking
          </Link>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        {loading && apiMode ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="customer-fade-delay rounded-2xl border border-dashed border-brand-200 bg-white/70 px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <CalendarPlus className="h-6 w-6" />
            </div>
            <p className="mt-4 font-display text-lg font-semibold text-slate-900">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-500">Pick a time and table — it only takes a minute.</p>
            <Link to="/book" className="btn-primary mt-5 inline-flex">
              Reserve a table
            </Link>
          </div>
        ) : (
          <div className="customer-fade-delay space-y-3">
            {bookings.map((r) => {
              const table = state.tables.find((t) => t.id === r.tableId)
              return (
                <div
                  key={r.id}
                  className="group overflow-hidden rounded-2xl border border-brand-900/5 bg-white/90 shadow-sm shadow-brand-900/5 transition sm:hover:-translate-y-0.5 sm:hover:shadow-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-stretch">
                    <div className="flex items-center gap-3 bg-gradient-to-br from-brand-700 to-teal-800 px-4 py-3 text-white sm:min-w-[7.5rem] sm:flex-col sm:justify-center sm:gap-0 sm:px-5 sm:py-4">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-brand-100">
                        {format(parseISO(r.date), 'MMM')}
                      </p>
                      <p className="font-display text-2xl font-semibold leading-none sm:text-3xl">
                        {format(parseISO(r.date), 'd')}
                      </p>
                      <p className="text-xs text-brand-100 sm:mt-1">{format(parseISO(r.date), 'yyyy')}</p>
                    </div>
                    <div className="flex flex-1 flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold text-slate-900 sm:text-lg">
                          {formatDateLabel(r.date)}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5 text-brand-600" />
                            {formatTime12h(r.time)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-brand-600" />
                            {r.guests} guests
                          </span>
                        </div>
                        <p className="mt-2 break-words text-sm text-slate-500">
                          {table?.name || 'Table TBD'} · Ref{' '}
                          <span className="font-medium text-slate-700">{r.id}</span>
                        </p>
                      </div>
                      <ReservationStatusBadge status={r.status} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </PublicShell>
  )
}
