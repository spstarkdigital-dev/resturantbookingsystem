import { Link, NavLink } from 'react-router-dom'
import { CalendarPlus, LogOut, Ticket, UserRound } from 'lucide-react'
import HotelLogo from '../common/HotelLogo'
import { clearAuth, getToken, getUser, homeForRole } from '../../services/apiClient'

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const user = getUser()
  const authed = !!getToken() && !!user
  const isCustomer = authed && user.role === 'customer'

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[11px] transition sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
      isActive
        ? 'bg-brand-700 text-white shadow-sm'
        : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
    }`

  const brand = (
    <div className="min-w-0">
      <HotelLogo />
      {isCustomer ? <p className="mt-0.5 hidden pl-[2.65rem] text-[11px] text-slate-500 sm:block sm:pl-12">Guest booking</p> : null}
    </div>
  )

  const logout = () => {
    clearAuth()
    window.location.href = '/'
  }

  return (
    <div className={`min-h-dvh ${isCustomer ? 'relative bg-[#f3f7f6]' : 'bg-slate-50'}`}>
      {isCustomer ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-20 h-72 w-72 rounded-full bg-brand-300/25 blur-3xl" />
          <div className="absolute -right-16 top-40 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-brand-100/50 blur-3xl" />
        </div>
      ) : null}

      <header
        className={`relative z-20 border-b ${
          isCustomer ? 'border-brand-900/5 bg-white/80 backdrop-blur-md' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          {isCustomer ? (
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">{brand}</div>
          ) : (
            <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
              {brand}
            </Link>
          )}
          <div className="ml-auto flex min-w-0 shrink-0 items-center justify-end gap-1.5 sm:gap-2">
            {isCustomer ? (
              <>
                <nav className="flex min-w-0 items-stretch gap-0.5 rounded-xl bg-slate-100/80 p-1">
                  <NavLink to="/book" className={navClass}>
                    <CalendarPlus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>Reserve</span>
                  </NavLink>
                  <NavLink to="/my-bookings" className={navClass}>
                    <Ticket className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>Bookings</span>
                  </NavLink>
                  <NavLink to="/profile" className={navClass}>
                    <UserRound className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span>Profile</span>
                  </NavLink>
                </nav>
                <button
                  type="button"
                  className="btn-danger h-10 shrink-0 px-2.5 sm:gap-1.5 sm:px-3"
                  onClick={logout}
                  aria-label="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">Logout</span>
                </button>
              </>
            ) : authed ? (
              <>
                <Link to={homeForRole(user.role)} className="btn-primary py-1.5 text-xs sm:text-sm">
                  Dashboard
                </Link>
                <button type="button" className="px-2 text-sm text-slate-500 hover:text-slate-800" onClick={logout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  state={{ from: '/book' }}
                  className="hidden px-2 text-sm text-slate-500 hover:text-slate-800 sm:inline"
                >
                  Reserve
                </Link>
                <Link to="/register" className="hidden px-2 text-sm text-slate-500 hover:text-slate-800 sm:inline">
                  Create account
                </Link>
                <Link to="/login" state={{ from: '/book' }} className="btn-primary py-1.5 text-xs sm:text-sm">
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="relative z-10 mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">{children}</div>
    </div>
  )
}
