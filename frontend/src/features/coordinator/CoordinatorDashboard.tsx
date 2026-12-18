import DashboardQuickActions from '../../components/dashboard/DashboardQuickActions'
import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UsersRound,
  XCircle,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'

import { useAuth } from '../auth/AuthContext'
import { coordinatorNavigation } from './coordinatorNavigation'

import {
  getCoordinatorIncidents,
} from '../../services/coordinatorService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentSeverity,
} from '../../types/incident'

interface DashboardStatistics {
  total: number
  reported: number
  verified: number
  assigned: number
  inProgress: number
  resolved: number
  closed: number
  rejected: number
}

const statusStyles: Record<IncidentStatus, string> = {
  REPORTED: 'bg-blue-400/10 text-blue-400',
  VERIFIED: 'bg-cyan-400/10 text-cyan-400',
  ASSIGNED: 'bg-violet-400/10 text-violet-400',
  IN_PROGRESS: 'bg-amber-400/10 text-amber-400',
  RESOLVED: 'bg-emerald-400/10 text-emerald-400',
  CLOSED: 'bg-slate-400/10 text-slate-400',
  REJECTED: 'bg-rose-400/10 text-rose-400',
}

const severityStyles: Record<IncidentSeverity, string> = {
  LOW: 'bg-emerald-400/10 text-emerald-400',
  MEDIUM: 'bg-amber-400/10 text-amber-400',
  HIGH: 'bg-orange-400/10 text-orange-400',
  CRITICAL: 'bg-rose-400/10 text-rose-400',
}

export default function CoordinatorDashboard() {
  const { user } = useAuth()

  const [statistics, setStatistics] =
    useState<DashboardStatistics | null>(null)

  const [incidents, setIncidents] =
    useState<IncidentResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const [
          all,
          reported,
          verified,
          assigned,
          inProgress,
          resolved,
          closed,
          rejected,
        ] = await Promise.all([
          getCoordinatorIncidents({ page: 0, size: 5 }),
          getCoordinatorIncidents({ status: 'REPORTED', size: 1 }),
          getCoordinatorIncidents({ status: 'VERIFIED', size: 1 }),
          getCoordinatorIncidents({ status: 'ASSIGNED', size: 1 }),
          getCoordinatorIncidents({ status: 'IN_PROGRESS', size: 1 }),
          getCoordinatorIncidents({ status: 'RESOLVED', size: 1 }),
          getCoordinatorIncidents({ status: 'CLOSED', size: 1 }),
          getCoordinatorIncidents({ status: 'REJECTED', size: 1 }),
        ])

        if (!active) return

        setStatistics({
          total: all.totalElements,
          reported: reported.totalElements,
          verified: verified.totalElements,
          assigned: assigned.totalElements,
          inProgress: inProgress.totalElements,
          resolved: resolved.totalElements,
          closed: closed.totalElements,
          rejected: rejected.totalElements,
        })

        setIncidents(
          [...all.content].sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime(),
          ),
        )

        setError('')
      } catch {
        if (active) {
          setError(
            'Unable to retrieve coordinator dashboard data.',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      active = false
    }
  }, [refreshKey, user?.id])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  const cards = [
    {
      label: 'Total Incidents',
      value: statistics?.total,
      description: 'All reported emergencies',
      icon: ClipboardList,
      color: 'bg-blue-400/10 text-blue-400',
    },
    {
      label: 'Pending Reviews',
      value: statistics?.reported,
      description: 'Awaiting verification',
      icon: ShieldCheck,
      color: 'bg-amber-400/10 text-amber-400',
    },
    {
      label: 'Awaiting Assignment',
      value: statistics?.verified,
      description: 'Verified incidents requiring responders',
      icon: UsersRound,
      color: 'bg-violet-400/10 text-violet-400',
    },
    {
      label: 'Assigned Missions',
      value: statistics?.assigned,
      description: 'Awaiting responder action',
      icon: Clock,
      color: 'bg-cyan-400/10 text-cyan-400',
    },
    {
      label: 'Active Missions',
      value: statistics?.inProgress,
      description: 'Response operations in progress',
      icon: Activity,
      color: 'bg-orange-400/10 text-orange-400',
    },
    {
      label: 'Resolved Incidents',
      value: statistics?.resolved,
      description: 'Awaiting final closure',
      icon: CheckCircle2,
      color: 'bg-emerald-400/10 text-emerald-400',
    },
    {
      label: 'Closed Incidents',
      value: statistics?.closed,
      description: 'Completed emergency operations',
      icon: CheckCircle2,
      color: 'bg-slate-400/10 text-slate-400',
    },
    {
      label: 'Rejected Incidents',
      value: statistics?.rejected,
      description: 'Reports rejected during review',
      icon: XCircle,
      color: 'bg-rose-400/10 text-rose-400',
    },
  ]

  return (
    <DashboardLayout
      title="Coordinator Dashboard"
      description="Monitor emergency reports and coordinate response operations."
      navigation={coordinatorNavigation}
    >
      <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-400/10 to-[#111a2b] p-7">

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Emergency Operations Center
          </p>

          <h2 className="text-2xl font-bold">
            Welcome, {user?.fullName}
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Oversee emergency incidents, coordinate rescue
            personnel and monitor response progress.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </section>

      <DashboardQuickActions
        actions={[
  {
    "label": "Review Incidents",
    "description": "Verify or reject pending reports.",
    "path": "/coordinator/reviews"
  },
  {
    "label": "Assign Responders",
    "description": "Allocate verified emergency incidents.",
    "path": "/coordinator/assignments"
  },
  {
    "label": "Monitor Missions",
    "description": "Track ongoing response operations.",
    "path": "/coordinator/missions"
  }
]}
      />

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
        >
          <AlertCircle size={20} className="shrink-0" />
          {error}
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111a2b] p-6 transition hover:border-white/20"
            >
              <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}>
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-400">
                {card.label}
              </p>

              <p className="mt-2 text-4xl font-bold tracking-tight">
                {loading || error ? '—' : card.value ?? '—'}
              </p>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                {card.description}
              </p>
            </article>
          )
        })}
      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <h2 className="text-xl font-semibold">
          Incident Status Distribution
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Current distribution across the incident lifecycle.
        </p>

        <div className="mt-7 space-y-5">
          {cards.slice(1).map((card) => {
            const count = card.value ?? 0

            const percentage =
              statistics && statistics.total > 0
                ? Math.min(100, count / statistics.total * 100)
                : 0

            return (
              <div key={card.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-slate-300">
                    {card.label}
                  </span>

                  <span className="font-semibold">
                    {loading || error ? '—' : count}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#070d18]">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                    style={{
                      width: `${loading || error ? 0 : percentage}%`,
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">

        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <div>
            <h2 className="text-xl font-semibold">
              Incident Reports
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Overview of the latest fetched incident reports.
            </p>
          </div>

          <ClipboardList
            size={24}
            className="text-emerald-400"
          />
        </div>

        {loading ? (
          <div className="flex flex-col items-center gap-4 py-20">
            <LoaderCircle
              size={32}
              className="animate-spin text-emerald-400"
            />

            <p className="text-sm text-slate-400">
              Loading incidents...
            </p>
          </div>
        ) : error ? (
          <div className="py-16 text-center">
            <p className="text-sm text-slate-400">
              Incident data is unavailable.
            </p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 text-sm font-semibold text-emerald-400"
            >
              Try again
            </button>
          </div>
        ) : incidents.length === 0 ? (
          <div className="py-16 text-center">
            <ClipboardList
              size={40}
              className="mx-auto mb-4 text-emerald-400"
            />

            <h3 className="font-semibold">
              No incidents available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Citizen reports will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left text-sm">

              <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Incident</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Severity</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Reported</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {incidents.map((incident) => (
                  <tr
                    key={incident.id}
                    className="hover:bg-white/[0.025]"
                  >
                    <td className="px-6 py-5">
                      <p className="max-w-xs break-words font-semibold">
                        {incident.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        #{incident.id}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400">
                        <MapPin size={16} className="shrink-0" />
                        <span className="max-w-48 break-words">
                          {incident.locationText}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${severityStyles[incident.severity]}`}>
                        {INCIDENT_SEVERITY_LABELS[incident.severity]}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[incident.status]}`}>
                        {INCIDENT_STATUS_LABELS[incident.status]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-5 text-slate-400">
                      {new Date(incident.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}

              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  )
}
