import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useApp } from '../context/AppContext'
import { TABLE_STATUS_META, TableStatusBadge } from '../components/common/StatusBadge'
import PageHeader from '../components/layout/PageHeader'
import type { TableStatus } from '../types'
import { getTableGuest } from '../services/tableService'
import { formatTime12h } from '../utils/time'

function shapeClass(shape: string) {
  if (shape === 'round') return 'rounded-full'
  if (shape === 'rect') return 'rounded-xl'
  return 'rounded-xl'
}

export default function TableManagement() {
  const { state, updateTableStatus } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | TableStatus>('all')
  const today = format(new Date(), 'yyyy-MM-dd')

  const selected = state.tables.find((t) => t.id === selectedId)
  const guest = useMemo(
    () => (selected ? getTableGuest(selected.id, state.reservations, today) : undefined),
    [selected, state.reservations, today]
  )

  const visible = state.tables.filter((t) => filter === 'all' || t.status === filter)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Floor"
        title="Table management"
        description="Interactive floor plan — tap a table to assign status or review guests."
        actions={
          <div className="flex flex-wrap gap-2">
            {(['all', 'available', 'reserved', 'occupied', 'cleaning'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize ${
                  filter === key ? 'bg-brand-700 text-white shadow-sm' : 'bg-white/90 text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {key === 'all' ? 'All' : TABLE_STATUS_META[key].label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
        <div className="card relative overflow-hidden bg-[linear-gradient(180deg,#f8fafc,#f1f5f9)]">
          <div className="border-b border-slate-100 bg-white/70 px-4 py-3 text-sm text-slate-500">
            Dining room · {visible.length} tables
          </div>

          {/* Mobile / tablet: tap-friendly grid */}
          <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 md:hidden">
            {visible.map((t) => {
              const meta = TABLE_STATUS_META[t.status]
              const isSel = t.id === selectedId
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-xl border-2 bg-white px-2 py-3 text-center shadow-sm ${
                    isSel ? 'border-brand-600 ring-2 ring-brand-200' : 'border-slate-200'
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-900">{t.name}</span>
                  <span className="text-[11px] text-slate-500">
                    {t.capacity} seats · {meta.label}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.color}`} />
                </button>
              )
            })}
          </div>

          {/* Desktop floor plan */}
          <div className="relative hidden h-[480px] w-full overflow-auto md:block lg:h-[560px]">
            <div className="relative min-h-[480px] min-w-[640px] h-full w-full">
              {visible.map((t) => {
                const meta = TABLE_STATUS_META[t.status]
                const isSel = t.id === selectedId
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    style={{ left: `${t.x}%`, top: `${t.y}%` }}
                    className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center border-2 bg-white shadow-sm transition hover:scale-105 ${shapeClass(
                      t.shape
                    )} ${isSel ? 'border-brand-600 ring-4 ring-brand-200' : 'border-slate-200'} ${
                      t.shape === 'rect' ? 'h-16 w-28' : 'h-16 w-16'
                    }`}
                    title={`${t.name} · ${t.capacity} seats · ${t.status}`}
                  >
                    <span className="text-sm font-semibold text-slate-900">{t.name}</span>
                    <span className="text-[10px] text-slate-500">{t.capacity}p</span>
                    <span className={`mt-0.5 h-1.5 w-1.5 rounded-full ${meta.color}`} />
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 bg-white/80 px-4 py-3">
            {(Object.keys(TABLE_STATUS_META) as TableStatus[]).map((key) => (
              <div key={key} className="flex items-center gap-1.5 text-xs text-slate-600">
                <span className={`h-2 w-2 rounded-full ${TABLE_STATUS_META[key].color}`} />
                {TABLE_STATUS_META[key].label}
              </div>
            ))}
          </div>
        </div>

        <div className="card h-fit p-5">
          {!selected ? (
            <div className="py-10 text-center">
              <p className="font-medium text-slate-800">Select a table</p>
              <p className="mt-1 text-sm text-slate-500">View assignment and update floor status.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold">{selected.name}</h2>
                  <p className="text-sm text-slate-500">
                    {selected.capacity} seats · {selected.zone} zone
                  </p>
                </div>
                <TableStatusBadge status={selected.status} />
              </div>

              {guest ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-900">{guest.customerName}</p>
                  <p className="text-slate-500">
                    {formatTime12h(guest.time)} · {guest.guests} guests · {guest.status}
                  </p>
                  <p className="mt-1 text-slate-500">{guest.phone}</p>
                  <p className="mt-1 text-xs text-slate-400">{guest.id}</p>
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-sm text-slate-500">
                  No active reservation on this table today.
                </p>
              )}

              <div>
                <p className="label">Set status</p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(TABLE_STATUS_META) as TableStatus[]).map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`rounded-lg px-3 py-2 text-sm font-medium capitalize ${
                        selected.status === status
                          ? 'bg-brand-700 text-white'
                          : 'bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-white'
                      }`}
                      onClick={() => updateTableStatus(selected.id, status)}
                    >
                      {TABLE_STATUS_META[status].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
