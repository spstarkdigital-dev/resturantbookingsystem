import { Link } from 'react-router-dom'
import { format, formatDistanceToNow } from 'date-fns'
import {
  CalendarCheck2,
  Users,
  Armchair,
  Clock3,
  Plus,
  Utensils,
  ArrowUpRight,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../context/AppContext'
import StatCard from '../components/common/StatCard'
import PageHeader from '../components/layout/PageHeader'
import { ReservationStatusBadge } from '../components/common/StatusBadge'
import EmptyState from '../components/common/EmptyState'
import { getUser } from '../services/apiClient'
import { formatTime12h } from '../utils/time'

export default function Dashboard() {
  const { stats, trends, state } = useApp()
  const user = getUser()
  const today = format(new Date(), 'yyyy-MM-dd')
  const firstName = user?.name?.split(' ')[0] || 'Team'

  const upcoming = state.reservations
    .filter((r) => r.date === today && ['confirmed', 'pending', 'seated'].includes(r.status))
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 6)

  const waiting = state.waitlist.filter((w) => w.status === 'waiting').slice(0, 4)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={`Good day, ${firstName}`}
        description={`${format(new Date(), 'EEEE, MMMM d')} · live seating & bookings`}
        actions={
          <Link to="/reservations" className="btn-primary">
            <Plus className="h-4 w-4" />
            New reservation
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 sm:gap-4">
        <StatCard label="Reservations today" value={stats.todayTotal} icon={CalendarCheck2} hint={`${stats.confirmed} upcoming`} />
        <StatCard label="Available tables" value={stats.available} icon={Armchair} accent="emerald" />
        <StatCard label="Occupied" value={stats.occupied} icon={Utensils} accent="rose" hint={`${stats.dining} dining`} />
        <StatCard label="Reserved" value={stats.reserved} icon={CalendarCheck2} accent="amber" />
        <StatCard label="Currently dining" value={stats.dining} icon={Users} accent="brand" hint={`${stats.covers} covers`} />
        <StatCard label="Waitlist" value={stats.waiting} icon={Clock3} accent="sky" hint={`${stats.cleaning} cleaning`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden p-5 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900">7-day reservation trend</h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">Bookings & covers</span>
          </div>
          <div className="mt-4 h-52 w-full min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis allowDecimals={false} width={28} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                  }}
                />
                <Legend />
                <Bar dataKey="bookings" name="Bookings" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="covers" name="Covers" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Recent activity</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {state.activity.slice(0, 6).map((a) => (
              <div key={a.id} className="px-5 py-3.5 transition hover:bg-slate-50/80">
                <p className="text-sm text-slate-800">{a.message}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {formatDistanceToNow(new Date(a.at), { addSuffix: true })}
                </p>
              </div>
            ))}
            {state.activity.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No recent activity</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Upcoming today</h2>
            <Link to="/reservations" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={CalendarCheck2} title="No upcoming bookings" description="Create a reservation to get started." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((r) => {
                const table = state.tables.find((t) => t.id === r.tableId)
                return (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{r.customerName}</p>
                      <p className="text-sm text-slate-500">
                        {formatTime12h(r.time)} · {r.guests} guests · {table?.name || 'Unassigned'} · {r.id}
                      </p>
                    </div>
                    <ReservationStatusBadge status={r.status} />
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Waiting now</h2>
            <Link to="/waitlist" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              Manage
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {waiting.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No guests waiting</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {waiting.map((w, i) => (
                <div key={w.id} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50/70">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 font-display text-sm font-semibold text-amber-700">
                    #{i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{w.customerName}</p>
                    <p className="text-sm text-slate-500">
                      {w.guests} guests · ~{w.quotedMinutes} min quoted
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
