import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { api, homeForRole, setToken, setUser, type AuthUser } from '../services/apiClient'
import { limitPhoneInput, phoneValidationMessage, PHONE_DIGIT_LENGTH } from '../utils/phone'

export default function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const sendOtp = async () => {
    setError('')
    if (!name.trim()) {
      setError('Name is required')
      return
    }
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
      const phoneErr = phoneValidationMessage(phone)
      if (phoneErr) throw new Error(phoneErr)
      const result = await api<{ accessToken: string; user: AuthUser; redirectTo?: string }>(
        '/auth/otp/register',
        {
          method: 'POST',
          auth: false,
          body: JSON.stringify({ name, phone, otp }),
        },
      )
      setToken(result.accessToken)
      setUser(result.user)
      navigate(result.redirectTo || homeForRole(result.user.role), { replace: true })
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 sm:py-10">
      <div className="card w-full max-w-md p-5 sm:p-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
        <h1 className="font-display text-2xl font-semibold text-slate-900">Create account</h1>
        <p className="mt-1 text-sm text-slate-500">New customers register with mobile number and OTP.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label">Full name</label>
            <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Mobile number</label>
            <input
              className="input"
              type="tel"
              inputMode="numeric"
              required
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
          {info && <p className="text-sm text-brand-700">{info}</p>}
          {error && <p className="text-sm text-rose-600">{error}</p>}

          {!otpSent ? (
            <button type="button" className="btn-primary w-full" disabled={loading || !phone || !name} onClick={sendOtp}>
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          ) : (
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Creating…' : 'Create account'}
            </button>
          )}
        </form>

        <p className="mt-6 text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-700">
            Login
          </Link>
        </p>
        <p className="mt-2 text-xs text-slate-400">OTP for now is always 1234</p>
      </div>
    </div>
  )
}
