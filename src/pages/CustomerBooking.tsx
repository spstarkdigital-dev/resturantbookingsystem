import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { CalendarDays, CheckCircle2, Minus, Plus, Ticket } from 'lucide-react'
import { useApp } from '../context/AppContext'
import PublicShell from '../components/layout/PublicShell'
import TablePicker from '../components/booking/TablePicker'
import type { ReservationInput, SeatingPreference } from '../types'
import { holdFromSettings, SLOT_INTERVAL_MINUTES } from '../utils/constants'
import { isSlotAvailable, isTableFreeAt } from '../services/allocationService'
import { getUser } from '../services/apiClient'
import { digitsOnly, limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../utils/phone'
import { buildTimeSlots, filterFutureSlots, formatTime12h, isWithinHours } from '../utils/time'

type Step = 'form' | 'confirm'

function emptyForm(prefill?: { name?: string; phone?: string }): ReservationInput {
  const user = getUser()
  return {
    customerName: prefill?.name ?? (user?.role === 'customer' ? user.name : '') ?? '',
    phone: limitPhoneInput(prefill?.phone ?? (user?.role === 'customer' ? user.phone || '' : '')),
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '19:00',
    guests: 2,
    notes: '',
    preference: 'any',
    tableId: '',
    source: 'customer',
  }
}

export default function CustomerBooking() {
  const { state, createReservation, previewAllocation, availableTables } = useApp()
  const { openTime, closeTime } = state.settings
  const holdMinutes = holdFromSettings(state.settings)
  const user = getUser()
  const lockedProfile = user?.role === 'customer' && !!(user.name && user.phone)
  const [step, setStep] = useState<Step>('form')
  const [refId, setRefId] = useState('')
  const [assignedTable, setAssignedTable] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<ReservationInput>(() => emptyForm())

  useEffect(() => {
    if (!lockedProfile || !user) return
    setForm((f) => ({
      ...f,
      customerName: user.name,
      phone: limitPhoneInput(user.phone || ''),
    }))
  }, [lockedProfile, user?.id, user?.name, user?.phone])

  const slots = useMemo(() => {
    const built = filterFutureSlots(
      buildTimeSlots(openTime, closeTime, SLOT_INTERVAL_MINUTES),
      form.date,
    )
    return built.map((time) => ({
      time,
      available: isSlotAvailable(
        state.tables,
        state.reservations,
        Number(form.guests) || 1,
        form.date,
        time,
        holdMinutes,
      ),
    }))
  }, [state.tables, state.reservations, form.guests, form.date, openTime, closeTime, holdMinutes])

  useEffect(() => {
    const times = slots.map((s) => s.time)
    if (times.length && !times.includes(form.time)) {
      const firstOpen = slots.find((s) => s.available)?.time || times[0]
      setForm((f) => ({ ...f, time: firstOpen }))
    }
  }, [slots, form.time])

  const alloc = previewAllocation(
    Number(form.guests) || 1,
    form.date,
    form.time,
    (form.preference as SeatingPreference) || 'any',
  )
  const freeTables = availableTables(Number(form.guests) || 1, form.date, form.time)
  const selectedTable = state.tables.find((t) => t.id === form.tableId)

  useEffect(() => {
    if (!form.tableId) return
    const stillOk =
      freeTables.some((t) => t.id === form.tableId) &&
      isTableFreeAt(form.tableId, form.date, form.time, state.reservations, null, holdMinutes)
    if (!stillOk) setForm((f) => ({ ...f, tableId: '' }))
  }, [form.tableId, form.date, form.time, freeTables, state.reservations])

  const set = <K extends keyof ReservationInput>(key: K, value: ReservationInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const bumpGuests = (delta: number) => {
    setForm((f) => ({
      ...f,
      guests: Math.min(20, Math.max(1, Number(f.guests) + delta)),
    }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.customerName.trim()) next.customerName = 'Please enter your name'
    const phoneErr = phoneValidationMessage(form.phone)
    if (phoneErr) next.phone = phoneErr
    if (!form.date) next.date = 'Select a date'
    if (!form.time) next.time = 'Select a time'
    if (!isWithinHours(form.time, openTime, closeTime)) {
      next.slot = `Bookings are only between ${formatTime12h(openTime)} and ${formatTime12h(closeTime)}`
    }
    if (!form.tableId) next.tableId = 'Please select an available table'
    else if (!freeTables.some((t) => t.id === form.tableId)) {
      next.tableId = 'Selected table is not available for this time'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const result = await createReservation({
      ...form,
      tableId: form.tableId || null,
      source: 'customer',
      status: 'confirmed',
    })
    if (!result.ok || !result.id) return
    setRefId(result.id)
    setAssignedTable(
      selectedTable
        ? `Table ${selectedTable.name} · ${selectedTable.capacity} seats`
        : result.reason || '',
    )
    setStep('confirm')
  }

  if (step === 'confirm') {
    return (
      <PublicShell>
        <div className="mx-auto max-w-md">
          <div className="customer-pop overflow-hidden rounded-2xl border border-brand-900/5 bg-white/95 text-center shadow-lg shadow-brand-900/10">
            <div className="bg-gradient-to-br from-brand-700 to-teal-800 px-6 py-8 text-white">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15 backdrop-blur">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-semibold">You&apos;re booked</h1>
              <p className="mt-1 text-sm text-brand-100">Show this reference when you arrive</p>
            </div>
            <div className="space-y-4 px-6 py-6">
              <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-brand-700">Reservation ID</p>
                <p className="mt-1 font-display text-2xl font-semibold tracking-wide text-brand-900">{refId}</p>
              </div>
              <div className="space-y-1 text-sm text-slate-600">
                <p>
                  <span className="font-medium text-slate-900">{form.customerName}</span> · {form.guests} guests
                </p>
                <p>
                  {form.date} · {formatTime12h(form.time)}
                </p>
                <p className="text-brand-800">{assignedTable}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setStep('form')
                    setForm(emptyForm())
                  }}
                >
                  Book again
                </button>
                <Link to="/my-bookings" className="btn-secondary">
                  <Ticket className="h-4 w-4" />
                  My bookings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PublicShell>
    )
  }

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="customer-fade">
          <p className="text-sm font-medium text-brand-700">
            {user?.name ? `Hi ${user.name.split(' ')[0]}` : 'Guest booking'}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Reserve a table
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Open {formatTime12h(openTime)} – {formatTime12h(closeTime)} · pick a time and table
          </p>
        </div>

        <form onSubmit={handleBook} className="customer-fade-delay space-y-5">
          <section className="overflow-hidden rounded-2xl border border-brand-900/5 bg-white/90 shadow-sm shadow-brand-900/5">
            <div className="border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-display text-base font-semibold text-slate-900">Your details</h2>
            </div>
            <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
              <div>
                <label className="label">
                  Your name <span className="text-rose-500">*</span>
                </label>
                <input
                  className={`input ${lockedProfile ? 'cursor-not-allowed bg-slate-50 text-slate-700' : ''} ${errors.customerName ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
                  placeholder="Full name"
                  required
                  readOnly={lockedProfile}
                  value={form.customerName}
                  onChange={
                    lockedProfile
                      ? undefined
                      : (e) => {
                          const value = e.target.value
                          set('customerName', value)
                          setErrors((prev) => {
                            const next = { ...prev }
                            if (!value.trim()) next.customerName = 'Please enter your name'
                            else delete next.customerName
                            return next
                          })
                        }
                  }
                />
                {errors.customerName && <p className="error-text">{errors.customerName}</p>}
              </div>
              <div>
                <label className="label">
                  Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  className={`input ${lockedProfile ? 'cursor-not-allowed bg-slate-50 text-slate-700' : ''} ${errors.phone ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  required
                  readOnly={lockedProfile}
                  maxLength={PHONE_DIGIT_LENGTH}
                  placeholder="10-digit mobile"
                  value={form.phone}
                  onChange={
                    lockedProfile
                      ? undefined
                      : (e) => {
                          const value = limitPhoneInput(e.target.value)
                          set('phone', value)
                          const msg = phoneValidationMessage(value)
                          setErrors((prev) => {
                            const next = { ...prev }
                            if (msg) next.phone = msg
                            else delete next.phone
                            return next
                          })
                        }
                  }
                />
                <div className="mt-1 flex items-center justify-between gap-2">
                  {errors.phone ? (
                    <p className="error-text mt-0">{errors.phone}</p>
                  ) : lockedProfile ? (
                    <p className="text-xs text-slate-400">From your profile</p>
                  ) : (
                    <span />
                  )}
                  {!lockedProfile && (
                    <p
                      className={`shrink-0 text-xs font-medium tabular-nums ${
                        digitsOnly(form.phone).length === PHONE_DIGIT_LENGTH
                          ? 'text-emerald-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {digitsOnly(form.phone).length} / {PHONE_DIGIT_LENGTH}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-brand-900/5 bg-white/90 shadow-sm shadow-brand-900/5">
            <div className="border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-display text-base font-semibold text-slate-900">When & party</h2>
            </div>
            <div className="space-y-5 px-5 py-5 sm:px-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Date</label>
                  <input
                    className="input"
                    type="date"
                    min={format(new Date(), 'yyyy-MM-dd')}
                    value={form.date}
                    onChange={(e) => set('date', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Guests</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn-secondary h-10 w-10 shrink-0 px-0"
                      onClick={() => bumpGuests(-1)}
                      aria-label="Fewer guests"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      className="input text-center font-display text-lg font-semibold tabular-nums"
                      type="number"
                      min={1}
                      max={20}
                      value={form.guests}
                      onChange={(e) => set('guests', Number(e.target.value))}
                    />
                    <button
                      type="button"
                      className="btn-secondary h-10 w-10 shrink-0 px-0"
                      onClick={() => bumpGuests(1)}
                      aria-label="More guests"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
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
                <div>
                  <label className="label">Special requests</label>
                  <input
                    className="input"
                    placeholder="Birthday, high chair…"
                    value={form.notes || ''}
                    onChange={(e) => set('notes', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-brand-700" />
                  <p className="label mb-0">Time</p>
                </div>
                {slots.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center text-sm text-slate-500">
                    No slots left for this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {slots.map(({ time, available }) => (
                      <button
                        key={time}
                        type="button"
                        disabled={!available}
                        onClick={() => set('time', time)}
                        className={`rounded-xl px-2 py-2.5 text-sm font-medium transition ${
                          form.time === time
                            ? 'bg-brand-700 text-white shadow-sm shadow-brand-900/20'
                            : available
                              ? 'bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-white hover:ring-brand-300'
                              : 'cursor-not-allowed bg-slate-100/80 text-slate-400 line-through'
                        }`}
                      >
                        {formatTime12h(time)}
                      </button>
                    ))}
                  </div>
                )}
                {errors.slot && <p className="error-text">{errors.slot}</p>}
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-brand-900/5 bg-white/90 shadow-sm shadow-brand-900/5">
            <div className="border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-display text-base font-semibold text-slate-900">Choose a table</h2>
            </div>
            <div className="space-y-4 px-5 py-5 sm:px-6">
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
              {errors.tableId && <p className="error-text">{errors.tableId}</p>}
              <div
                className={`rounded-xl px-3.5 py-2.5 text-sm ${
                  form.tableId
                    ? 'bg-brand-50 text-brand-900 ring-1 ring-brand-100'
                    : 'bg-slate-50 text-slate-600 ring-1 ring-slate-100'
                }`}
              >
                {selectedTable
                  ? `Selected ${selectedTable.name} · ${selectedTable.capacity} seats · ${selectedTable.zone}`
                  : alloc.ok
                    ? alloc.reason
                    : alloc.reason}
              </div>
            </div>
          </section>

          <div className="sticky bottom-3 z-10 -mx-3 bg-gradient-to-t from-[#f3f7f6] via-[#f3f7f6]/95 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 sm:bottom-4 sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0">
            <button
              type="submit"
              className="btn-primary w-full px-6 py-3 text-base shadow-lg shadow-brand-900/20 sm:ml-auto sm:flex sm:w-auto"
              disabled={!form.tableId || slots.length === 0}
            >
              Confirm reservation
            </button>
          </div>
        </form>
      </div>
    </PublicShell>
  )
}
