import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../features/auth/AuthContext'
import { ROLE_DASHBOARD_PATHS } from '../types/auth'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  RadioTower,
  ShieldCheck,
  Truck,
  UsersRound,
} from 'lucide-react'

type ApiStatus = 'checking' | 'online' | 'offline'

const modules = [
  {
    title: 'Citizen',
    description: 'Report emergencies and track incident progress.',
    icon: UsersRound,
  },
  {
    title: 'Coordinator',
    description: 'Review incidents and coordinate rescue teams.',
    icon: RadioTower,
  },
  {
    title: 'Responder',
    description: 'Manage assigned missions and update progress.',
    icon: Truck,
  },
  {
    title: 'Administrator',
    description: 'Manage platform access and operations.',
    icon: ShieldCheck,
  },
]

const stages = [
  'Reported',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
]

function App() {
  const { user, isLoading } = useAuth()
  const [apiStatus, setApiStatus] =
    useState<ApiStatus>('checking')

  useEffect(() => {
    const controller = new AbortController()

    fetch('/actuator/health', {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          setApiStatus('offline')
          return
        }

        const data = (await response.json()) as {
          status?: string
        }

        setApiStatus(
          data.status === 'UP' ? 'online' : 'offline',
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setApiStatus('offline')
        }
      })

    return () => controller.abort()
  }, [])

  return (
    <div className="min-h-screen bg-[#070d18] text-white">
      <div className="mx-auto max-w-7xl px-6">
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-white/10 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950">
              <Activity size={25} strokeWidth={2.6} />
            </div>

            <div>
              <div className="text-xl font-bold tracking-tight">
                RescueGrid
              </div>
              <div className="text-[11px] tracking-[0.2em] text-slate-400 uppercase">
                Response Coordination
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === 'online'
                  ? 'bg-emerald-400'
                  : apiStatus === 'offline'
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
              }`}
            />
            {apiStatus === 'online'
              ? 'Backend online'
              : apiStatus === 'offline'
                ? 'Backend offline'
                : 'Checking backend'}
          </div>

          <nav className="flex flex-wrap items-center gap-3">
            {!isLoading && (
              user ? (
                <Link
                  to={ROLE_DASHBOARD_PATHS[user.role]}
                  className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    Sign in
                  </Link>

                  <Link
                    to="/register"
                    className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
                  >
                    Create account
                  </Link>
                </>
              )
            )}
          </nav>
        </header>

        <main>
          <section className="grid gap-12 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-medium text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Emergency Response Platform
              </div>

              <h1 className="max-w-2xl text-5xl font-bold leading-[1.1] tracking-tight md:text-6xl">
                Every second
                <span className="block text-emerald-400">
                  matters.
                </span>
              </h1>

              <p className="mt-7 max-w-lg text-lg leading-8 text-slate-400">
                A unified platform connecting citizens,
                coordinators and rescue responders throughout
                the emergency response lifecycle.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <a
                  href="#modules"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Explore the platform
                  <ArrowRight size={17} />
                </a>

                <a
                  href="/actuator/health"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Check API health
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111a2b] p-6 shadow-2xl shadow-black/30 md:p-8">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium tracking-widest text-emerald-400 uppercase">
                    System workflow
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">
                    Incident lifecycle
                  </h2>
                </div>

                <div className="rounded-xl bg-emerald-400/10 p-3 text-emerald-400">
                  <ClipboardCheck size={23} />
                </div>
              </div>

              <div className="space-y-3">
                {stages.map((stage, index) => (
                  <div
                    key={stage}
                    className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.035] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xs font-bold text-emerald-300">
                      {String(index + 1).padStart(2, '0')}
                    </div>

                    <div className="flex-1">
                      <p className="text-sm font-semibold">
                        {stage}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Lifecycle stage
                      </p>
                    </div>

                    <CheckCircle2
                      size={19}
                      className="text-slate-600"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section
            id="modules"
            className="border-t border-white/10 py-16"
          >
            <div className="mb-9">
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <MapPin size={16} />
                Platform modules
              </div>

              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                One platform. Four roles.
              </h2>

              <p className="mt-3 max-w-xl text-slate-400">
                Dedicated workspaces for everyone involved
                in an emergency response.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {modules.map(({ title, description, icon: Icon }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 transition hover:border-emerald-400/30 hover:bg-white/[0.055]"
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                    <Icon size={24} />
                  </div>

                  <h3 className="text-lg font-semibold">
                    {title}
                  </h3>

                  <p className="mt-3 min-h-16 text-sm leading-6 text-slate-400">
                    {description}
                  </p>

                  <div className="mt-6 text-xs font-medium text-slate-500">
                    Dashboard integration upcoming
                  </div>
                </article>
              ))}
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-7 text-xs text-slate-500">
          <span>© RescueGrid — Emergency Response Coordination</span>
          <span>Frontend foundation · Local development</span>
        </footer>
      </div>
    </div>
  )
}

export default App
