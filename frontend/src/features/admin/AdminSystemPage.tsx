import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { adminNavigation } from './adminNavigation'

interface HealthResponse {
  status: string
  groups?: string[]
  components?: Record<string, {
    status: string
  }>
}

export default function AdminSystemPage() {
  const [health, setHealth] =
    useState<HealthResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkedAt, setCheckedAt] =
    useState<string | null>(null)

  const [responseTime, setResponseTime] =
    useState<number | null>(null)

  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      const startedAt = performance.now()

      try {
        const response = await fetch('/actuator/health', {
          signal: controller.signal,
          cache: 'no-store',
        })

        const result = await response.json() as HealthResponse

        if (controller.signal.aborted) return

        if (typeof result.status !== 'string') {
          throw new Error('Invalid health response')
        }

        setHealth(result)
        setResponseTime(
          Math.round(performance.now() - startedAt),
        )

        setCheckedAt(new Date().toLocaleString())
        setError('')
      } catch {
        if (!controller.signal.aborted) {
          setHealth(null)
          setResponseTime(null)
          setError('Backend health information is unavailable.')
          setCheckedAt(new Date().toLocaleString())
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void checkHealth()

    return () => controller.abort()
  }, [refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  const healthy = health?.status === 'UP'
  const databaseStatus = health?.components?.db?.status

  const cards = [
    {
      label: 'Backend API',
      value: health?.status ?? 'Unavailable',
      icon: Server,
      color: healthy ? 'text-emerald-400' : 'text-rose-400',
    },
    {
      label: 'Database',
      value: databaseStatus ?? 'Not exposed',
      icon: Database,
      color: databaseStatus === 'UP'
        ? 'text-emerald-400'
        : databaseStatus
          ? 'text-rose-400'
          : 'text-slate-400',
    },
    {
      label: 'Health Request Time',
      value: responseTime !== null
        ? `${responseTime} ms`
        : 'Unavailable',
      icon: Activity,
      color: 'text-blue-400',
    },
  ]

  return (
    <DashboardLayout
      title="System Overview"
      description="Monitor RescueGrid backend health and service availability."
      navigation={adminNavigation}
    >

      <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-white/10 bg-[#111a2b] p-7">

        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500">
            Platform Health
          </p>

          <h2 className={`mt-3 flex items-center gap-3 text-2xl font-bold ${
            loading
              ? 'text-slate-400'
              : healthy
                ? 'text-emerald-400'
                : 'text-rose-400'
          }`}>

            {loading ? (
              <LoaderCircle className="animate-spin" size={27} />
            ) : healthy ? (
              <CheckCircle2 size={27} />
            ) : (
              <AlertCircle size={27} />
            )}

            {loading
              ? 'Checking system health'
              : healthy
                ? 'Backend reports healthy'
                : health
                  ? `Backend status: ${health.status}`
                  : 'Health check unavailable'}

          </h2>

          <p className="mt-3 text-sm text-slate-400">
            Last checked: {checkedAt ?? 'Not checked yet'}
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh Health
        </button>

      </section>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          {error}
        </div>
      )}

      <section className="grid gap-6 md:grid-cols-3">

        {cards.map(({ label, value, icon: Icon, color }) => (
          <article
            key={label}
            className="rounded-2xl border border-white/10 bg-[#111a2b] p-6"
          >
            <Icon size={28} className={color} />

            <p className="mt-5 text-sm text-slate-400">
              {label}
            </p>

            <p className={`mt-3 text-2xl font-bold ${color}`}>
              {loading ? '—' : value}
            </p>
          </article>
        ))}

      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <h2 className="text-xl font-semibold">
          Health Indicators
        </h2>

        {loading ? (
          <p className="mt-5 text-sm text-slate-400">
            Retrieving health information...
          </p>
        ) : health?.components &&
          Object.keys(health.components).length > 0 ? (
          <div className="mt-6 space-y-4">
            {Object.entries(health.components).map(
              ([name, component]) => (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-xl bg-[#070d18] p-4"
                >
                  <span className="font-medium">{name}</span>

                  <span className={
                    component.status === 'UP'
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }>
                    {component.status}
                  </span>
                </div>
              ),
            )}
          </div>
        ) : (
          <p className="mt-5 text-sm leading-6 text-slate-400">
            Individual component health information is
            not currently available from the health endpoint.
          </p>
        )}

        {!!health?.groups?.length && !loading && (
          <div className="mt-6">
            <p className="mb-3 text-sm text-slate-400">
              Configured health groups
            </p>

            <div className="flex flex-wrap gap-3">
              {health.groups.map((group) => (
                <span
                  key={group}
                  className="rounded-full bg-white/5 px-4 py-2 text-xs text-slate-300"
                >
                  {group}
                </span>
              ))}
            </div>
          </div>
        )}

      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <h2 className="flex items-center gap-3 text-xl font-semibold">
          <ShieldCheck size={23} className="text-emerald-400" />
          Application Configuration
        </h2>

        <p className="mt-2 text-xs text-slate-500">
          Configured technology stack, not live security diagnostics.
        </p>

        <dl className="mt-6 space-y-4 text-sm">

          {[
            ['Backend', 'Java 21 / Spring Boot'],
            ['Frontend', 'React / TypeScript / Vite'],
            ['Database Engine', 'PostgreSQL 16'],
            ['Authentication', 'JWT Bearer Tokens'],
            ['Authorization', 'Role-based access control'],
            ['Database Migration', 'Flyway'],
            ['Environment', import.meta.env.MODE],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-3 border-b border-white/5 pb-4"
            >
              <dt className="text-slate-400">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}

        </dl>

      </section>

    </DashboardLayout>
  )
}
