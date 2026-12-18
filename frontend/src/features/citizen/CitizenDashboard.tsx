import DashboardQuickActions from '../../components/dashboard/DashboardQuickActions'
import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  MapPin,
  RefreshCw,
  XCircle,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'

import { citizenNavigation } from './citizenNavigation'

import { useAuth } from '../auth/AuthContext'
import { getMyIncidents } from '../../services/incidentService'

import {
  ACTIVE_INCIDENT_STATUSES,
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentSeverity,
} from '../../types/incident'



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

export default function CitizenDashboard() {
  const { user } = useAuth()

  const [incidents, setIncidents] = useState<IncidentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const data = await getMyIncidents()

        if (active) {
          setIncidents(data)
          setError('')
        }
      } catch {
        if (active) {
          setError(
            'Unable to retrieve your incidents. Please try again.',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadIncidents()

    return () => {
      active = false
    }
  }, [refreshKey, user?.id])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  const totalIncidents = incidents.length

  const activeIncidents = incidents.filter((incident) =>
    ACTIVE_INCIDENT_STATUSES.includes(incident.status),
  ).length

  const resolvedIncidents = incidents.filter(
    (incident) =>
      incident.status === 'RESOLVED' ||
      incident.status === 'CLOSED',
  ).length

  const rejectedIncidents = incidents.filter(
    (incident) => incident.status === 'REJECTED',
  ).length

  const recentIncidents = [...incidents]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime(),
    )
    .slice(0, 5)

  const statistics = [
    {
      label: 'Total Incidents',
      value: totalIncidents,
      description: 'All your reported incidents',
      icon: ClipboardList,
      color: 'bg-blue-400/10 text-blue-400',
    },
    {
      label: 'Active Incidents',
      value: activeIncidents,
      description: 'Currently awaiting or receiving response',
      icon: Activity,
      color: 'bg-amber-400/10 text-amber-400',
    },
    {
      label: 'Resolved / Closed',
      value: resolvedIncidents,
      description: 'Incidents successfully addressed',
      icon: CheckCircle2,
      color: 'bg-emerald-400/10 text-emerald-400',
    },
    {
      label: 'Rejected Incidents',
      value: rejectedIncidents,
      description: 'Reports rejected after review',
      icon: XCircle,
      color: 'bg-rose-400/10 text-rose-400',
    },
  ]

  return (
    <DashboardLayout
      title="Citizen Dashboard"
      description="Report emergencies and monitor your incident progress."
      navigation={citizenNavigation}
    >
      <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-400/10 to-[#111a2b] p-7">

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Citizen Workspace
          </p>

          <h2 className="text-2xl font-bold">
            Welcome, {user?.fullName}
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Stay informed about your emergency reports
            and their response status.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium transition hover:bg-white/10 disabled:opacity-50"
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
    "label": "Report Incident",
    "description": "Submit a new emergency report.",
    "path": "/citizen/report"
  },
  {
    "label": "Track Incidents",
    "description": "Monitor your reports and status history.",
    "path": "/citizen/incidents"
  }
]}
      />

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300"
        >
          <AlertCircle size={19} className="shrink-0" />
          {error}
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((stat) => {
          const Icon = stat.icon

          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-[#111a2b] p-6 transition hover:border-white/20"
            >
              <div
                className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}
              >
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-400">
                {stat.label}
              </p>

              <p className="mt-2 text-4xl font-bold tracking-tight">
                {loading || error ? '—' : stat.value}
              </p>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                {stat.description}
              </p>
            </article>
          )
        })}

      </section>

      <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6">
          <div>
            <h2 className="text-xl font-semibold">
              Recent Incidents
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Your five most recent emergency reports.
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
              Incident data is currently unavailable.
            </p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 text-sm font-semibold text-emerald-400"
            >
              Try again
            </button>
          </div>
        ) : recentIncidents.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-20 text-center">

            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-400">
              <ClipboardList size={30} />
            </div>

            <h3 className="text-lg font-semibold">
              No incidents reported
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
              Your emergency reports will appear here
              once they have been submitted.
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
                {recentIncidents.map((incident) => (
                  <tr
                    key={incident.id}
                    className="transition hover:bg-white/[0.025]"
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
                        <MapPin size={15} className="shrink-0" />
                        <span className="max-w-48 break-words">
                          {incident.locationText}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${severityStyles[incident.severity]}`}
                      >
                        {INCIDENT_SEVERITY_LABELS[incident.severity]}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[incident.status]}`}
                      >
                        {INCIDENT_STATUS_LABELS[incident.status]}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-5 text-slate-400">
                      {new Date(
                        incident.createdAt,
                      ).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </section>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/5 p-4">

        <AlertCircle
          size={19}
          className="shrink-0 text-amber-400"
        />

        <p className="text-xs leading-6 text-slate-400">
          For immediate life-threatening emergencies,
          contact your local emergency services directly.
        </p>

      </div>

    </DashboardLayout>
  )
}
