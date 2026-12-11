import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Map,
  CalendarDays,
  Users,
  X,
  LogIn,
  LogOut,
  UserCog,
  ChartColumn,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import HotelLogo from '../common/HotelLogo'
import { clearAuth, getToken, getUser } from '../../services/apiClient'

const baseLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tables', label: 'Floor Plan', icon: Map },
  { to: '/reservations', label: 'Reservations', icon: CalendarDays },
  { to: '/waitlist', label: 'Waiting List', icon: Users },
]

interface Props {
  open: boolean
  onClose: () => void
}

export default function Sidebar({ open, onClose }: Props) {
  const { stats } = useApp()
  const user = getUser()
  const authed = !!getToken() && !!user
  const links =
    user?.role === 'admin'
      ? [
          ...baseLinks,
          { to: '/analytics', label: 'Data analyser', icon: ChartColumn },
          { to: '/users', label: 'Users', icon: UserCog },
        ]
      : baseLinks

  const initial = (user?.name || 'S').trim().charAt(0).toUpperCase()

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[16.5rem] shrink-0 flex-col overflow-hidden border-r border-white/5 bg-slate-950 text-slate-200 transition-transform lg:static lg:z-30 lg:h-full lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-10 top-0 h-40 w-40 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="absolute bottom-24 right-0 h-32 w-32 rounded-full bg-teal-400/10 blur-3xl" />
        </div>

        <div className="relative flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-5">
          <div className="min-w-0">
            <HotelLogo light size="md" nameClassName="text-base" />
            <p className="mt-1 pl-[3.25rem] text-[11px] capitalize tracking-wide text-slate-400">
              {user?.role || 'Staff'} workspace
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="relative min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Menu</p>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/dashboard'}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-950/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0 opacity-90" />
              <span className="flex-1">{label}</span>
              {label === 'Waiting List' && stats.waiting > 0 && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-semibold text-amber-200">
                  {stats.waiting}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="relative shrink-0 space-y-3 border-t border-white/10 bg-slate-950/80 p-4 backdrop-blur">
          {user && (
            <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700/80 font-display text-sm font-semibold text-white">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{user.name}</p>
                <p className="truncate text-[11px] capitalize text-slate-400">{user.role}</p>
              </div>
            </div>
          )}
          {authed ? (
            <button
              type="button"
              className="btn-danger w-full"
              onClick={() => {
                clearAuth()
                window.location.href = '/'
              }}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
              onClick={onClose}
            >
              <LogIn className="h-4 w-4" />
              Login
            </Link>
          )}
        </div>
      </aside>
    </>
  )
}
