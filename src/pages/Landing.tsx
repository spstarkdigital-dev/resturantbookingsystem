import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck2, LayoutGrid, UserRound } from 'lucide-react'
import HotelLogo from '../components/common/HotelLogo'
import { getToken, getUser, homeForRole } from '../services/apiClient'
import { HOTEL_NAME } from '../utils/brand'

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2400&q=80'

export default function Landing() {
  const user = getUser()
  const authed = !!getToken() && !!user

  return (
    <div className="min-h-dvh bg-slate-950 text-white">
      <section className="relative flex min-h-dvh flex-col overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt={`${HOTEL_NAME} dining room`}
            className="h-full w-full object-cover landing-hero-pan"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/50" />
        </div>

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 sm:py-5">
          <HotelLogo light nameClassName="text-base sm:text-xl" />
          {authed ? (
            <Link to={homeForRole(user.role)} className="btn-primary text-xs sm:text-sm">
              Open app
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/login" className="btn-primary text-xs sm:text-sm">
              Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-6">
          <div className="landing-fade">
            <HotelLogo
              stacked
              light
              size="lg"
              nameClassName="text-4xl sm:text-6xl lg:text-7xl"
            />
          </div>
          <p className="landing-fade-delay mt-4 max-w-lg text-lg text-slate-200 sm:mt-5 sm:text-xl">
            Book a table as a guest — or run the floor as staff. One calm place for reservations and seating.
          </p>

          <div className="landing-fade-delay mt-8 flex w-full max-w-md flex-col gap-3 sm:mt-10 sm:max-w-none sm:flex-row">
            {authed ? (
              <Link
                to={homeForRole(user.role)}
                className="btn-primary w-full justify-center px-6 py-3.5 text-base sm:w-auto"
              >
                Continue as {user.name}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-primary w-full justify-center px-6 py-3.5 text-base sm:w-auto">
                  Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 py-3.5 text-base font-medium text-white backdrop-blur transition hover:bg-white/15 sm:w-auto"
                >
                  Create guest account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="relative border-t border-white/10 bg-slate-950 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Who is it for?</h2>
          <p className="mt-2 max-w-2xl text-slate-400">Two simple paths. Pick the one that matches you.</p>

          <div className="mt-10 grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <p className="text-sm font-medium text-brand-300">Guests</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-white">Reserve a table</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Create an account with your mobile number, choose a date and time, pick an open table at {HOTEL_NAME},
                and see your bookings anytime.
              </p>
              {!authed && (
                <Link
                  to="/register"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand-300 hover:text-brand-200"
                >
                  Create guest account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-brand-300">Hotel team</p>
              <h3 className="mt-1 font-display text-xl font-semibold text-white">Run the floor</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Staff and admins log in with email to manage reservations, the live floor plan, and the walk-in
                waitlist from one dashboard.
              </p>
              {!authed && (
                <Link
                  to="/login"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-brand-300 hover:text-brand-200"
                >
                  Staff login
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="relative border-t border-white/10 bg-slate-900/40 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">What we offer</h2>
          <p className="mt-2 max-w-2xl text-slate-400">Three jobs — nothing more to learn first.</p>

          <ul className="mt-10 space-y-8 sm:space-y-10">
            {[
              {
                icon: CalendarCheck2,
                title: 'Reservations',
                text: 'Guests book online. Staff confirm, seat, and complete — with one-hour table holds so the next hour can be booked cleanly.',
              },
              {
                icon: LayoutGrid,
                title: 'Live floor',
                text: 'See which tables are free, reserved, occupied, or cleaning, and update status as guests arrive and leave.',
              },
              {
                icon: UserRound,
                title: 'Walk-in waitlist',
                text: 'When the floor is full, add walk-ins in order and assign the next suitable table when it opens.',
              },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 sm:gap-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700/30 text-brand-200">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-white/10 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <HotelLogo light size="sm" nameClassName="text-sm" />
          <p className="text-xs text-slate-500">Table reservations & seating</p>
        </div>
      </footer>
    </div>
  )
}
