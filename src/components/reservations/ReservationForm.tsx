import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useApp } from '../../context/AppContext'
import TablePicker from '../booking/TablePicker'
import type { Reservation, ReservationInput, ReservationStatus, SeatingPreference } from '../../types'
import { holdFromSettings, SLOT_INTERVAL_MINUTES } from '../../utils/constants'
import { limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../../utils/phone'
import { buildTimeSlots, filterFutureSlots, formatTime12h, isWithinHours } from '../../utils/time'

interface Props {
  initial?: Reservation | null
  mode?: 'create' | 'edit'
  source?: 'staff' | 'customer'
  onSubmit: (input: ReservationInput) => void
  onCancel: () => void
}

const empty = (): ReservationInput => ({
  customerName: '',
  phone: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  time: '19:00',
  guests: 2,
  notes: '',
  preference: 'any',
  tableId: '',
  status: 'confirmed',
})

export default function ReservationForm({ initial, mode = 'create', source = 'staff', onSubmit, onCancel }: Props) {
  const { state, previewAllocation } = useApp()
  const [form, setForm] = useState<ReservationInput>(empty())
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (initial) {
      setForm({
        customerName: initial.customerName,
        phone: limitPhoneInput(initial.phone),
        date: initial.date,
        time: initial.time,
        guests: initial.guests,
        notes: initial.notes,
        preference: initial.preference,
        tableId: initial.tableId || '',
        status: initial.status,
      })
    } else {
      setForm(empty())
    }
  }, [initial])

  const { openTime, closeTime, diningMinutes, cleaningBufferMinutes } = state.settings
  const holdMinutes = holdFromSettings(state.settings)
  const timeSlots = useMemo(() => {
    const slots = buildTimeSlots(openTime, closeTime, SLOT_INTERVAL_MINUTES)
    return filterFutureSlots(slots, form.date)
  }, [openTime, closeTime, form.date])

  useEffect(() => {
    if (timeSlots.length && !timeSlots.includes(form.time)) {
      setForm((f) => ({ ...f, time: timeSlots[0] }))
    }
  }, [timeSlots, form.time])

  const alloc = previewAllocation(
    Number(form.guests) || 1,
    form.date,
    form.time,
    (form.preference as SeatingPreference) || 'any',
    initial?.id
  )
  const set = <K extends keyof ReservationInput>(key: K, value: ReservationInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.customerName.trim()) next.customerName = 'Name is required'
    const phoneErr = phoneValidationMessage(form.phone)
    if (phoneErr) next.phone = phoneErr
    if (!form.date) next.date = 'Date is required'
    if (!form.time) next.time = 'Time is required'
    if (!form.guests || Number(form.guests) < 1) next.guests = 'Enter at least 1 guest'
    if (!isWithinHours(form.time, openTime, closeTime)) {
      next.time = `Time must be between ${formatTime12h(openTime)} and ${formatTime12h(closeTime)}`
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    onSubmit({
      ...form,
      tableId: form.tableId || null,
      source,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Customer name</label>
          <input className="input" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} />
          {errors.customerName && <p className="error-text">{errors.customerName}</p>}
        </div>
        <div>
          <label className="label">Phone</label>
          <input
            className="input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={PHONE_DIGIT_LENGTH}
            placeholder="9876543210"
            value={form.phone}
            onChange={(e) => set('phone', limitPhoneInput(e.target.value))}
          />
          {errors.phone && <p className="error-text">{errors.phone}</p>}
        </div>
        <div>
          <label className="label">Guests</label>
          <input
            className="input"
            type="number"
            min={1}
            max={20}
            value={form.guests}
            onChange={(e) => set('guests', Number(e.target.value))}
          />
          {errors.guests && <p className="error-text">{errors.guests}</p>}
        </div>
        <div>
          <label className="label">Date</label>
          <input className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
        </div>
        <div>
          <label className="label">Time</label>
          <select className="input" value={form.time} onChange={(e) => set('time', e.target.value)} required>
            {timeSlots.length === 0 && <option value="">No slots available</option>}
            {timeSlots.map((t) => (
              <option key={t} value={t}>
                {formatTime12h(t)}
              </option>
            ))}
          </select>
          {errors.time && <p className="error-text">{errors.time}</p>}
          <p className="mt-1 text-xs text-slate-400">
            Open {formatTime12h(openTime)} – {formatTime12h(closeTime)}
          </p>
        </div>
        <div>
          <label className="label">Seating preference</label>
          <select
            className="input"
            value={form.preference}
            onChange={(e) => set('preference', e.target.value as SeatingPreference)}
          >
            <option value="any">Any</option>
            <option value="window">Window</option>
            <option value="booth">Booth</option>
            <option value="patio">Patio</option>
            <option value="quiet">Quiet</option>
          </select>
        </div>
        {mode === 'edit' && (
          <div>
            <label className="label">Status</label>
            <select
              className="input"
              value={form.status}
              onChange={(e) => set('status', e.target.value as ReservationStatus)}
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="seated">Seated</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No-show</option>
            </select>
          </div>
        )}
        <div className="sm:col-span-2">
          <label className="label">Special requests</label>
          <textarea
            className="input min-h-[80px]"
            value={form.notes || ''}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Allergies, celebration, accessibility…"
          />
        </div>

        <div className="sm:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="label mb-0">Select table</label>
            <button
              type="button"
              className="text-xs font-medium text-brand-700 hover:text-brand-800"
              onClick={() => set('tableId', '')}
            >
              Auto-assign
              {alloc.table ? ` (${alloc.table.name})` : ''}
            </button>
          </div>
          <TablePicker
            tables={state.tables}
            reservations={state.reservations}
            guests={Number(form.guests) || 1}
            date={form.date}
            time={form.time}
            value={form.tableId}
            onChange={(tableId) => set('tableId', tableId)}
            holdMinutes={holdMinutes}
          />
          {!form.tableId && (
            <p className="mt-2 text-xs text-slate-500">
              No table selected — smart seating will use {alloc.table ? alloc.table.name : 'the best available table'}.
            </p>
          )}
        </div>
      </div>

      <div
        className={`rounded-lg border px-3 py-2 text-sm ${
          alloc.ok ? 'border-brand-100 bg-brand-50 text-brand-800' : 'border-rose-100 bg-rose-50 text-rose-700'
        }`}
      >
        {alloc.reason}
        <p className="mt-1 text-xs opacity-80">
          Each booking holds the table for {holdMinutes} min ({diningMinutes} dining
          {cleaningBufferMinutes ? ` + ${cleaningBufferMinutes} cleaning` : ''}).
        </p>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={!alloc.ok && !form.tableId && mode === 'create'}>
          {mode === 'edit' ? 'Save changes' : 'Create reservation'}
        </button>
      </div>
    </form>
  )
}
