import { ArrowUpRight, Zap } from 'lucide-react'
import { Link } from 'react-router'

interface QuickAction {
  label: string
  description: string
  path: string
}

interface DashboardQuickActionsProps {
  actions: QuickAction[]
}

export default function DashboardQuickActions({
  actions,
}: DashboardQuickActionsProps) {
  return (
    <section className="mb-8">

      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
        <Zap size={20} className="text-emerald-400" />
        Quick Actions
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {actions.map((action) => (
          <Link
            key={action.path}
            to={action.path}
            className="group flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#111a2b] p-5 transition hover:border-emerald-400/40 hover:bg-emerald-400/5"
          >
            <div className="min-w-0">
              <h3 className="text-sm font-semibold transition group-hover:text-emerald-400">
                {action.label}
              </h3>

              <p className="mt-2 text-xs leading-5 text-slate-400">
                {action.description}
              </p>
            </div>

            <ArrowUpRight
              size={20}
              className="shrink-0 text-slate-500 transition group-hover:text-emerald-400"
            />
          </Link>
        ))}

      </div>

    </section>
  )
}
