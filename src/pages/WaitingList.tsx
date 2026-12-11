import { useEffect, useMemo, useState } from 'react'
import { differenceInMinutes, formatDistanceToNow } from 'date-fns'
import { Plus, Users, Armchair, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import WaitlistForm from '../components/waiting-list/WaitlistForm'
import EmptyState from '../components/common/EmptyState'
import PageHeader from '../components/layout/PageHeader'

function WaitTime({ joinedAt }: { joinedAt: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  const mins = differenceInMinutes(now, new Date(joinedAt))
  return <span>{mins < 1 ? 'Just now' : `${mins} min waiting`}</span>
}

export default function WaitingList() {
  const { state, addWaitlist, assignWaitlist, removeWaitlist, stats } = useApp()
  const [open, setOpen] = useState(false)
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const active = useMemo(
    () =>
      state.waitlist
        .filter((w) => w.status === 'waiting')
        .filter((w) => {
          const q = query.trim().toLowerCase()
          if (!q) return true
          return w.customerName.toLowerCase().includes(q) || w.phone.toLowerCase().includes(q)
        })
        .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()),
    [state.waitlist, query]
  )

  const seated = state.waitlist.filter((w) => w.status === 'seated').slice(-5).reverse()

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Walk-ins"
        title="Waiting list"
        description="Fair queue by arrival time — assign the smallest suitable free table."
        actions={
          <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add walk-in
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-sm text-slate-500">Currently waiting</p>
          <p className="mt-1 font-display text-2xl font-semibold">{active.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Available tables</p>
          <p className="mt-1 font-display text-2xl font-semibold">{stats.available}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Avg quoted wait</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {active.length
              ? `${Math.round(active.reduce((s, w) => s + w.quotedMinutes, 0) / active.length)} min`
              : '—'}
          </p>
        </div>
      </div>

      <div className="card p-4">
        <input
          className="input"
          placeholder="Search waitlist…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {active.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No one on the waitlist"
          description="Add walk-in guests when the floor is full."
          action={
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add walk-in
            </button>
          }
        />
      ) : (
        <div className="grid gap-3">
          {active.map((w, index) => (
            <div key={w.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 font-display text-sm font-semibold text-amber-700">
                  #{index + 1}
                </div>
                <div>
                  <p className="font-semibold text-slate-900">{w.customerName}</p>
                  <p className="text-sm text-slate-500">
                    {w.guests} guests · quoted {w.quotedMinutes} min · <WaitTime joinedAt={w.joinedAt} />
                  </p>
                  {w.notes && <p className="mt-1 text-xs text-slate-400">{w.notes}</p>}
                  {w.phone && <p className="text-xs text-slate-400">{w.phone}</p>}
                </div>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
                <button type="button" className="btn-primary w-full sm:w-auto" onClick={() => assignWaitlist(w.id)}>
                  <Armchair className="h-4 w-4" />
                  Assign table
                </button>
                <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => setRemoveId(w.id)}>
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {seated.length > 0 && (
        <div className="card">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-base font-semibold">Recently seated</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {seated.map((w) => {
              const table = state.tables.find((t) => t.id === w.tableId)
              return (
                <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm sm:px-5">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{w.customerName}</p>
                    <p className="text-slate-500">
                      Seated at {table?.name || 'table'} · joined{' '}
                      {formatDistanceToNow(new Date(w.joinedAt), { addSuffix: true })}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                    Seated
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Modal open={open} title="Add walk-in guest" onClose={() => setOpen(false)}>
        <WaitlistForm
          onSubmit={(data) => {
            addWaitlist(data)
            setOpen(false)
          }}
          onCancel={() => setOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={!!removeId}
        title="Remove from waitlist?"
        message="This guest will be removed from the queue."
        confirmLabel="Remove"
        danger
        onCancel={() => setRemoveId(null)}
        onConfirm={() => {
          if (removeId) removeWaitlist(removeId)
          setRemoveId(null)
        }}
      />
    </div>
  )
}
