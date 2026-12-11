import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Plus, Search, Pencil, Check, XCircle, UserCheck, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import ReservationForm from '../components/reservations/ReservationForm'
import EmptyState from '../components/common/EmptyState'
import PageHeader from '../components/layout/PageHeader'
import { ReservationStatusBadge } from '../components/common/StatusBadge'
import type { Reservation, ReservationInput } from '../types'
import { formatTime12h } from '../utils/time'

export default function Reservations() {
  const { state, createReservation, updateReservation, setReservationStatus } = useApp()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Reservation | null>(null)
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'))

  const filtered = useMemo(() => {
    return state.reservations
      .filter((r) => (dateFilter ? r.date === dateFilter : true))
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .filter((r) => {
        const q = query.trim().toLowerCase()
        if (!q) return true
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  }, [state.reservations, dateFilter, statusFilter, query])

  const handleCreate = async (input: ReservationInput) => {
    const result = await createReservation(input)
    if (result.ok) setOpen(false)
  }

  const handleUpdate = async (input: ReservationInput) => {
    if (!editing) return
    const result = await updateReservation(editing.id, input)
    if (result.ok) setEditing(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bookings"
        title="Reservations"
        description="Create, edit, confirm, seat, and complete bookings with smart allocation."
        actions={
          <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New reservation
          </button>
        }
      />

      <div className="card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name, phone, or reservation ID…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <input className="input lg:w-44" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          <select className="input lg:w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="seated">Seated</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No-show</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No reservations found"
          description="Try another date or clear filters."
          action={
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New reservation
            </button>
          }
        />
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((r) => {
              const table = state.tables.find((t) => t.id === r.tableId)
              return (
                <div key={r.id} className="card space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{r.customerName}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {r.phone} · {r.id}
                      </p>
                    </div>
                    <ReservationStatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-600">
                    {r.date} · {formatTime12h(r.time)} · {r.guests} guests · {table?.name || '—'}
                  </p>
                  <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-2">
                    <button type="button" className="btn-ghost p-2" title="Edit" onClick={() => setEditing(r)}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    {r.status === 'pending' && (
                      <button
                        type="button"
                        className="btn-ghost p-2 text-violet-700"
                        title="Confirm"
                        onClick={() => setReservationStatus(r.id, 'confirmed')}
                      >
                        <ShieldCheck className="h-4 w-4" />
                      </button>
                    )}
                    {(r.status === 'confirmed' || r.status === 'pending') && (
                      <button
                        type="button"
                        className="btn-ghost p-2 text-brand-700"
                        title="Check in / seat"
                        onClick={() => setReservationStatus(r.id, 'seated')}
                      >
                        <UserCheck className="h-4 w-4" />
                      </button>
                    )}
                    {['confirmed', 'seated', 'pending'].includes(r.status) && (
                      <button
                        type="button"
                        className="btn-ghost p-2 text-emerald-700"
                        title="Complete"
                        onClick={() => setReservationStatus(r.id, 'completed')}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    {!['cancelled', 'completed'].includes(r.status) && (
                      <button
                        type="button"
                        className="btn-ghost p-2 text-rose-600"
                        title="Cancel"
                        onClick={() => setCancelId(r.id)}
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="min-w-[720px] w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Guest</th>
                    <th className="px-4 py-3 font-medium">When</th>
                    <th className="px-4 py-3 font-medium">Party</th>
                    <th className="px-4 py-3 font-medium">Table</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => {
                    const table = state.tables.find((t) => t.id === r.tableId)
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{r.customerName}</p>
                          <p className="text-xs text-slate-500">
                            {r.phone} · {r.id}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {r.date}
                          <br />
                          <span className="font-medium text-slate-800">{formatTime12h(r.time)}</span>
                        </td>
                        <td className="px-4 py-3">{r.guests}</td>
                        <td className="px-4 py-3">{table?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <ReservationStatusBadge status={r.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <button type="button" className="btn-ghost p-2" title="Edit" onClick={() => setEditing(r)}>
                              <Pencil className="h-4 w-4" />
                            </button>
                            {r.status === 'pending' && (
                              <button
                                type="button"
                                className="btn-ghost p-2 text-violet-700"
                                title="Confirm"
                                onClick={() => setReservationStatus(r.id, 'confirmed')}
                              >
                                <ShieldCheck className="h-4 w-4" />
                              </button>
                            )}
                            {(r.status === 'confirmed' || r.status === 'pending') && (
                              <button
                                type="button"
                                className="btn-ghost p-2 text-brand-700"
                                title="Check in / seat"
                                onClick={() => setReservationStatus(r.id, 'seated')}
                              >
                                <UserCheck className="h-4 w-4" />
                              </button>
                            )}
                            {['confirmed', 'seated', 'pending'].includes(r.status) && (
                              <button
                                type="button"
                                className="btn-ghost p-2 text-emerald-700"
                                title="Complete"
                                onClick={() => setReservationStatus(r.id, 'completed')}
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            {!['cancelled', 'completed'].includes(r.status) && (
                              <button
                                type="button"
                                className="btn-ghost p-2 text-rose-600"
                                title="Cancel"
                                onClick={() => setCancelId(r.id)}
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal open={open} title="New reservation" onClose={() => setOpen(false)} wide>
        <ReservationForm onSubmit={handleCreate} onCancel={() => setOpen(false)} />
      </Modal>

      <Modal open={!!editing} title="Edit reservation" onClose={() => setEditing(null)} wide>
        {editing && (
          <ReservationForm mode="edit" initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />
        )}
      </Modal>

      <ConfirmDialog
        open={!!cancelId}
        title="Cancel reservation?"
        message="This will free the assigned table for overlapping time slots."
        confirmLabel="Cancel booking"
        danger
        onCancel={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) setReservationStatus(cancelId, 'cancelled')
          setCancelId(null)
        }}
      />
    </div>
  )
}
