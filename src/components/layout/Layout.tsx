import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import Sidebar from './Sidebar'
import { useApp } from '../../context/AppContext'
import HotelLogo from '../common/HotelLogo'
import { getUser } from '../../services/apiClient'

export default function Layout() {
  const [open, setOpen] = useState(false)
  const { toast } = useApp()
  const user = getUser()

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f1f5f4]">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 top-0 h-64 w-64 rounded-full bg-brand-200/30 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-48 w-48 rounded-full bg-teal-100/40 blur-3xl" />
        </div>

        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/75 px-3 py-3 backdrop-blur-md sm:px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button type="button" className="btn-ghost p-2" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <HotelLogo nameClassName="text-base" />
              <p className="mt-0.5 pl-[2.65rem] text-[11px] capitalize text-slate-500 sm:pl-12">
                {user?.role || 'Staff'}
              </p>
            </div>
          </div>
        </header>

        <main className="relative z-10 min-h-0 min-w-0 flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-4 left-3 right-3 z-[60] mx-auto max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg sm:bottom-6 sm:left-auto sm:right-6 ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white'
              : toast.type === 'info'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-950 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}
