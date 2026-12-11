import type { Reservation, Table } from '../../types'
import { isTableFreeAt } from '../../services/allocationService'

type TableOptionStatus = 'available' | 'booked' | 'too_small' | 'unavailable'

const styles: Record<TableOptionStatus, string> = {
  available: 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400 hover:bg-emerald-100',
  booked: 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-700 opacity-90',
  too_small: 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400',
  unavailable: 'cursor-not-allowed border-amber-200 bg-amber-50 text-amber-800 opacity-90',
}

const labels: Record<TableOptionStatus, string> = {
  available: 'Available',
  booked: 'Booked',
  too_small: 'Too small',
  unavailable: 'Unavailable',
}

interface Props {
  tables: Table[]
  reservations: Reservation[]
  guests: number
  date: string
  time: string
  value: string | null | undefined
  onChange: (tableId: string) => void
  holdMinutes?: number
}

function statusForTableWithHold(
  table: Table,
  guests: number,
  date: string,
  time: string,
  reservations: Reservation[],
  holdMinutes?: number,
): TableOptionStatus {
  if (table.capacity < guests) return 'too_small'
  if (!isTableFreeAt(table.id, date, time, reservations, null, holdMinutes)) return 'booked'
  if (table.status === 'cleaning' || table.status === 'occupied') return 'unavailable'
  return 'available'
}

export default function TablePicker({
  tables,
  reservations,
  guests,
  date,
  time,
  value,
  onChange,
  holdMinutes,
}: Props) {
  const options = [...tables]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((table) => ({
      table,
      status: statusForTableWithHold(table, guests, date, time, reservations, holdMinutes),
    }))

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unavailable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Too small
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {options.map(({ table, status }) => {
          const selected = value === table.id
          const disabled = status !== 'available'
          return (
            <button
              key={table.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(table.id)}
              className={`rounded-xl border px-2 py-3 text-center transition ${
                selected
                  ? 'border-brand-600 bg-brand-700 text-white ring-2 ring-brand-200'
                  : styles[status]
              }`}
              title={`${table.name} · ${table.capacity} seats · ${labels[status]}`}
            >
              <p className="font-display text-base font-semibold">{table.name}</p>
              <p className={`text-[11px] ${selected ? 'text-brand-100' : 'opacity-80'}`}>
                {table.capacity} seats
              </p>
              <p className={`mt-1 text-[10px] font-medium uppercase tracking-wide ${selected ? 'text-white/80' : ''}`}>
                {selected ? 'Selected' : labels[status]}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
