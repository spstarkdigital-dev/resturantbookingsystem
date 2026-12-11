import { useState } from 'react'
import { limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../../utils/phone'

interface Props {
  onSubmit: (data: {
    customerName: string
    phone: string
    guests: number
    quotedMinutes: number
    notes: string
  }) => void
  onCancel: () => void
}

export default function WaitlistForm({ onSubmit, onCancel }: Props) {
  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    guests: 2,
    quotedMinutes: 20,
    notes: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!form.customerName.trim()) next.customerName = 'Name is required'
    if (form.phone.trim()) {
      const phoneErr = phoneValidationMessage(form.phone)
      if (phoneErr) next.phone = phoneErr
    }
    setErrors(next)
    if (Object.keys(next).length) return
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Guest name</label>
        <input
          className="input"
          value={form.customerName}
          onChange={(e) => setForm({ ...form, customerName: e.target.value })}
        />
        {errors.customerName && <p className="error-text">{errors.customerName}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Phone</label>
          <input
            className="input"
            type="tel"
            inputMode="numeric"
            maxLength={PHONE_DIGIT_LENGTH}
            placeholder="9876543210"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: limitPhoneInput(e.target.value) })}
          />
          {errors.phone && <p className="error-text">{errors.phone}</p>}
        </div>
        <div>
          <label className="label">Party size</label>
          <input
            className="input"
            type="number"
            min={1}
            max={20}
            value={form.guests}
            onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Quoted wait (min)</label>
          <input
            className="input"
            type="number"
            min={5}
            max={120}
            step={5}
            value={form.quotedMinutes}
            onChange={(e) => setForm({ ...form, quotedMinutes: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Notes</label>
          <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary">
          Add to waitlist
        </button>
      </div>
    </form>
  )
}
