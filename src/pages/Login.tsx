import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api, homeForRole, setToken, setUser, type AuthUser } from '../services/apiClient'
import HotelLogo from '../components/common/HotelLogo'
import { HOTEL_NAME } from '../utils/brand'
import { limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../utils/phone'

type Mode = 'email' | 'otp'

type AuthResponse = {
  accessToken: string
  user: AuthUser
  redirectTo?: string
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [mode, setMode] = useState<Mode>('otp')
  const [email, setEmail] = useState('staff@seatflow.local')
  const [password, setPassword] = useState('password123')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const finish = (result: AuthResponse) => {
    setToken(result.accessToken)
    setUser(result.user)
    const roleHome = result.redirectTo || homeForRole(result.user.role)
    const next =
      from && result.user.role === 'customer' && (from === '/book' || from.startsWith('/my-') || from === '/profile')
        ? from
        : roleHome
    navigate(next, { replace: true })
    window.location.reload()
  }

  const sendOtp = async () => {
    setError('')
    setInfo('')
    const phoneErr = phoneValidationMessage(phone)
    if (phoneErr) {
      setError(phoneErr)
      return
    }
    setLoading(true)
    try {
      const res = await api<{ message: string; otpHint?: string }>('/auth/otp/request', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ phone }),
      })
      setOtpSent(true)
      setInfo(`${res.message}. Dev OTP: ${res.otpHint || '1234'}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (mode === 'email') {
        const result = await api<AuthResponse>('/auth/login', {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ email, password }),
        })
        finish(result)
      } else {
        const phoneErr = phoneValidationMessage(phone)
        if (phoneErr) throw new Error(phoneErr)
        const result = await api<AuthResponse>('/auth/otp/login', {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ phone, otp }),
        })
        finish(result)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="relative hidden w-1/2 overflow-hidden bg-slate-950 lg:block">
        <div className="absolute -left-16 top-20 h-72 w-72 rounded-full bg-brand-700/40 blur-3xl" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
          <Link to="/">
            <HotelLogo light size="md" nameClassName="text-xl" />
          </Link>
          <div>
            <h2 className="font-display text-3xl font-semibold leading-snug">Welcome back</h2>
            <p className="mt-3 max-w-md text-slate-400">
              Login with mobile OTP or email. You&apos;ll be taken to the right workspace for your role.
            </p>
          </div>
          <p className="text-xs text-slate-500">© {HOTEL_NAME}</p>
        </div>
      </div>

      <div className="flex w-full flex-col justify-center px-4 py-8 sm:px-6 sm:py-10 lg:w-1/2">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 sm:mb-8">
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <h1 className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">Login</h1>
          <p className="mt-2 text-sm text-slate-500">Admin, staff, and customers use the same login.</p>

          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-sm font-medium ${mode === 'otp' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
              onClick={() => setMode('otp')}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              className={`rounded-lg px-3 py-2 text-sm font-medium ${mode === 'email' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
              onClick={() => setMode('email')}
            >
              Email
            </button>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === 'email' ? (
              <>
                <div>
                  <label className="label">Email</label>
                  <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label className="label">Password</label>
                  <input
                    className="input"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="label">Mobile number</label>
                  <input
                    className="input"
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={PHONE_DIGIT_LENGTH}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(limitPhoneInput(e.target.value))}
                  />
                </div>
                {otpSent && (
                  <div>
                    <label className="label">OTP</label>
                    <input
                      className="input"
                      required
                      placeholder="1234"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </div>
                )}
                {!otpSent ? (
                  <button type="button" className="btn-primary w-full" disabled={loading || !phone} onClick={sendOtp}>
                    {loading ? 'Sending…' : 'Send OTP'}
                  </button>
                ) : null}
              </>
            )}

            {info && <p className="text-sm text-brand-700">{info}</p>}
            {error && <p className="text-sm text-rose-600">{error}</p>}

            {(mode === 'email' || otpSent) && (
              <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
                {loading ? 'Signing in…' : 'Login'}
              </button>
            )}
          </form>

          <p className="mt-6 text-sm text-slate-500">
            New customer?{' '}
            <Link to="/register" className="font-medium text-brand-700 hover:text-brand-800">
              Create account
            </Link>
          </p>
          <p className="mt-3 break-words text-xs text-slate-400">
            Demo: admin@ / staff@ seatflow.local · password123 · OTP 1234 · customer 9999999999
          </p>
        </div>
      </div>
    </div>
  )
}
