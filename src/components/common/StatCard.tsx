import type { LucideIcon } from 'lucide-react'

interface Props {
  label: string
  value: string | number
  icon?: LucideIcon
  hint?: string
  accent?: 'brand' | 'amber' | 'rose' | 'slate' | 'sky' | 'emerald'
}

const accents = {
  brand: 'from-brand-600 to-teal-800 text-white',
  amber: 'from-amber-500 to-orange-600 text-white',
  rose: 'from-rose-500 to-rose-700 text-white',
  slate: 'from-slate-500 to-slate-700 text-white',
  sky: 'from-sky-500 to-cyan-700 text-white',
  emerald: 'from-emerald-500 to-teal-700 text-white',
}

export default function StatCard({ label, value, icon: Icon, hint, accent = 'brand' }: Props) {
  return (
    <div className="card group relative overflow-hidden p-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-brand-50/80 transition group-hover:scale-110" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-slate-900 sm:text-3xl">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl bg-gradient-to-br p-2.5 shadow-sm ${accents[accent]}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  )
}
