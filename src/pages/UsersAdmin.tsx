import { useEffect, useState } from 'react'
import PageHeader from '../components/layout/PageHeader'
import { api, type AuthUser } from '../services/apiClient'
import { limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../utils/phone'

type FormState = {
  name: string
  role: AuthUser['role']
  email: string
  password: string
  phone: string
}

const empty: FormState = {
  name: '',
  role: 'staff',
  email: '',
  password: '',
  phone: '',
}

export default function UsersAdmin() {
  const [users, setUsers] = useState<AuthUser[]>([])
  const [form, setForm] = useState<FormState>(empty)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [loading, setLoading] = useState(false)

  const load = async () => {
    const rows = await api<AuthUser[]>('/auth/users')
    setUsers(rows)
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load users'))
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setOk('')
    try {
      if (form.phone.trim()) {
        const phoneErr = phoneValidationMessage(form.phone)
        if (phoneErr) throw new Error(phoneErr)
      }
      if (!form.email.trim() && !form.phone.trim()) {
        throw new Error('Provide email or a valid phone number')
      }
      await api('/auth/users', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          role: form.role,
          email: form.email || undefined,
          password: form.password || undefined,
          phone: form.phone || undefined,
        }),
      })
      setForm(empty)
      setOk('User created')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Users"
        description="Create admin, staff, or customer accounts."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="card space-y-4 p-5">
          <h2 className="font-display text-base font-semibold">Create user</h2>
          <div>
            <label className="label">Name</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AuthUser['role'] })}>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="customer">Customer</option>
            </select>
          </div>
          <div>
            <label className="label">Email (optional for OTP-only)</label>
            <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Password (required if email set)</label>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Mobile</label>
            <input
              className="input"
              type="tel"
              inputMode="numeric"
              maxLength={PHONE_DIGIT_LENGTH}
              placeholder="9876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: limitPhoneInput(e.target.value) })}
            />
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          {ok && <p className="text-sm text-emerald-700">{ok}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving…' : 'Create user'}
          </button>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <h2 className="font-display text-base font-semibold">All users</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {users.map((u) => (
              <div key={u.id} className="flex items-start justify-between gap-3 px-5 py-3.5 text-sm transition hover:bg-slate-50/80">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{u.name}</p>
                  <p className="truncate text-slate-500">
                    {u.email || '—'} · {u.phone || '—'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium capitalize text-brand-800">
                  {u.role}
                </span>
              </div>
            ))}
            {users.length === 0 && <p className="px-5 py-8 text-center text-sm text-slate-500">No users</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
