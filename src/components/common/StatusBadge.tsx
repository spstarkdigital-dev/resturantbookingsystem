import type { ReservationStatus, TableStatus } from '../../types'

const TABLE: Record<TableStatus, { label: string; color: string; soft: string }> = {
  available: { label: 'Available', color: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  reserved: { label: 'Reserved', color: 'bg-amber-500', soft: 'bg-amber-50 text-amber-700 border-amber-200' },
  occupied: { label: 'Occupied', color: 'bg-rose-500', soft: 'bg-rose-50 text-rose-700 border-rose-200' },
  cleaning: { label: 'Cleaning', color: 'bg-sky-500', soft: 'bg-sky-50 text-sky-700 border-sky-200' },
}

const RES: Record<ReservationStatus, string> = {
  pending: 'bg-violet-50 text-violet-700 border-violet-200',
  confirmed: 'bg-amber-50 text-amber-700 border-amber-200',
  seated: 'bg-brand-50 text-brand-700 border-brand-200',
  completed: 'bg-slate-100 text-slate-600 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-600 border-rose-200',
  no_show: 'bg-orange-50 text-orange-700 border-orange-200',
}

export function TableStatusBadge({ status }: { status: TableStatus }) {
  const meta = TABLE[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.soft}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.color}`} />
      {meta.label}
    </span>
  )
}

export function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${RES[status]}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export { TABLE as TABLE_STATUS_META }
