import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, Mail, Phone, Ticket, UserRound } from 'lucide-react'
import PublicShell from '../components/layout/PublicShell'
import { api, getUser, type AuthUser } from '../services/apiClient'
import { limitPhoneInput } from '../utils/phone'

export default function CustomerProfile() {
  const cached = getUser()
  const [user, setUser] = useState<AuthUser | null>(cached)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await api<AuthUser>('/auth/me')
        if (!cancelled) {
          setUser(me)
          localStorage.setItem('seatflow_user', JSON.stringify(me))
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load profile')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const phoneDisplay = user?.phone ? limitPhoneInput(user.phone) : '—'
  const initial = (user?.name || 'G').trim().charAt(0).toUpperCase()

  return (
    <PublicShell>
      <div className="mx-auto max-w-lg space-y-6">
        <div className="customer-fade">
          <p className="text-sm font-medium text-brand-700">Account</p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Your details used for reservations</p>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="customer-fade-delay overflow-hidden rounded-2xl border border-brand-900/5 bg-white/90 shadow-sm shadow-brand-900/5">
          <div className="flex items-center gap-4 border-b border-slate-100 bg-gradient-to-br from-brand-700 to-teal-800 px-5 py-6 text-white">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 font-display text-2xl font-semibold backdrop-blur">
              {initial}
            </div>
            <div>
              <p className="font-display text-xl font-semibold">{user?.name || 'Guest'}</p>
              <p className="text-sm text-brand-100">Customer account</p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 px-5 py-1">
            <div className="flex items-start gap-3 py-4">
              <UserRound className="mt-0.5 h-4 w-4 text-brand-600" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Name</p>
                <p className="mt-0.5 font-medium text-slate-900">{user?.name || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 py-4">
              <Phone className="mt-0.5 h-4 w-4 text-brand-600" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Mobile</p>
                <p className="mt-0.5 font-medium tabular-nums text-slate-900">{phoneDisplay}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 py-4">
              <Mail className="mt-0.5 h-4 w-4 text-brand-600" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Email</p>
                <p className="mt-0.5 font-medium text-slate-900">{user?.email || 'Not set'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="customer-fade-delay flex flex-wrap gap-3">
          <Link to="/book" className="btn-primary">
            <CalendarPlus className="h-4 w-4" />
            Reserve a table
          </Link>
          <Link to="/my-bookings" className="btn-secondary">
            <Ticket className="h-4 w-4" />
            My bookings
          </Link>
        </div>
      </div>
    </PublicShell>
  )
}
