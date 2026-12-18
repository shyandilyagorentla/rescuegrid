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
  Truck,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { responderNavigation } from './responderNavigation'
import { useAuth } from '../auth/AuthContext'

import {
  getMyAssignments,
} from '../../services/responderService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentStatus,
  IncidentSeverity,
} from '../../types/incident'

import type {
  IncidentAssignmentResponse,
} from '../../types/assignment'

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

export default function ResponderDashboard() {
  const { user } = useAuth()

  const [assignments, setAssignments] =
    useState<IncidentAssignmentResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadAssignments() {
      try {
        const firstPage = await getMyAssignments(0, 100)

        const records = [...firstPage.content]

        for (
          let page = 1;
          page < firstPage.totalPages;
          page++
        ) {
          if (!active) return

          const result = await getMyAssignments(page, 100)

          records.push(...result.content)
        }

        if (!active) return

        const uniqueRecords = [
          ...new Map(
            records.map((record) => [record.id, record]),
          ).values(),
        ]

        setAssignments(uniqueRecords)
        setError('')
      } catch {
        if (active) {
          setError(
            'Unable to retrieve your mission assignments.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadAssignments()

    return () => {
      active = false
    }
  }, [refreshKey, user?.id])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  const countByStatus = (status: IncidentStatus) =>
    assignments.filter(
      (assignment) => assignment.status === status,
    ).length

  const cards = [
    {
      label: 'Total Assignments',
      value: assignments.length,
      description: 'All missions assigned to you',
      icon: ClipboardList,
      color: 'bg-blue-400/10 text-blue-400',
    },
    {
      label: 'Awaiting Response',
      value: countByStatus('ASSIGNED'),
      description: 'Missions ready to start',
      icon: Clock,
      color: 'bg-violet-400/10 text-violet-400',
    },
    {
      label: 'Active Missions',
      value: countByStatus('IN_PROGRESS'),
      description: 'Response operations underway',
      icon: Activity,
      color: 'bg-amber-400/10 text-amber-400',
    },
    {
      label: 'Resolved Missions',
      value: countByStatus('RESOLVED'),
      description: 'Awaiting coordinator closure',
      icon: CheckCircle2,
      color: 'bg-emerald-400/10 text-emerald-400',
    },
    {
      label: 'Closed Missions',
      value: countByStatus('CLOSED'),
      description: 'Completed response operations',
      icon: CheckCircle2,
      color: 'bg-slate-400/10 text-slate-400',
    },
  ]

  const recentAssignments = [...assignments]
    .sort(
      (a, b) =>
        new Date(b.assignedAt).getTime() -
        new Date(a.assignedAt).getTime(),
    )
    .slice(0, 5)

  return (
    <DashboardLayout
      title="Responder Dashboard"
      description="Manage your assigned emergency response missions."
      navigation={responderNavigation}
    >
      <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-400/10 to-[#111a2b] p-7">

        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Truck size={17} />
            Emergency Response Unit
          </p>

          <h2 className="text-2xl font-bold">
            Welcome, {user?.fullName}
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Monitor your assigned missions and coordinate
            effective emergency response operations.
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
    "label": "My Assignments",
    "description": "View your assigned emergency missions.",
    "path": "/responder/assignments"
  },
  {
    "label": "Active Missions",
    "description": "Start and resolve assigned missions.",
    "path": "/responder/missions"
  },
  {
    "label": "Completed Missions",
    "description": "Review completed response operations.",
    "path": "/responder/completed"
  }
]}
      />

      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">

        {cards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111a2b] p-6"
            >
              <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}>
                <Icon size={24} />
              </div>

              <p className="text-sm font-medium text-slate-400">
                {card.label}
              </p>

              <p className="mt-2 text-4xl font-bold tracking-tight">
                {loading || error ? '—' : card.value}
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
          Mission Status Distribution
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Overview of your assigned response operations.
        </p>

        <div className="mt-7 space-y-5">

          {cards.slice(1).map((card) => {
            const percentage =
              assignments.length > 0
                ? card.value / assignments.length * 100
                : 0

            return (
              <div key={card.label}>

                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-slate-300">
                    {card.label}
                  </span>

                  <span className="font-semibold">
                    {loading || error ? '—' : card.value}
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
              Recent Assignments
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Your five most recent emergency response missions.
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
              Loading assignments...
            </p>

          </div>
        ) : error ? (
          <div className="py-16 text-center">

            <p className="text-sm text-slate-400">
              Assignment data is unavailable.
            </p>

            <button
              type="button"
              onClick={refresh}
              className="mt-4 text-sm font-semibold text-emerald-400"
            >
              Try again
            </button>

          </div>
        ) : recentAssignments.length === 0 ? (
          <div className="px-6 py-20 text-center">

            <Truck
              size={42}
              className="mx-auto mb-5 text-emerald-400"
            />

            <h3 className="text-lg font-semibold">
              No assigned missions
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Missions will appear when a coordinator
              assigns an incident to you.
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
                  <th className="px-6 py-4">Assigned</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {recentAssignments.map((assignment) => (
                  <tr
                    key={assignment.id}
                    className="hover:bg-white/[0.025]"
                  >

                    <td className="px-6 py-5">

                      <p className="max-w-xs break-words font-semibold">
                        {assignment.incidentTitle}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Incident #{assignment.incidentId}
                      </p>

                    </td>

                    <td className="px-6 py-5">

                      <div className="flex items-center gap-2 text-slate-400">
                        <MapPin
                          size={16}
                          className="shrink-0"
                        />

                        <span className="max-w-48 break-words">
                          {assignment.locationText}
                        </span>
                      </div>

                    </td>

                    <td className="px-6 py-5">

                      <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${severityStyles[assignment.severity]}`}>
                        {INCIDENT_SEVERITY_LABELS[assignment.severity]}
                      </span>

                    </td>

                    <td className="px-6 py-5">

                      <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[assignment.status]}`}>
                        {INCIDENT_STATUS_LABELS[assignment.status]}
                      </span>

                    </td>

                    <td className="whitespace-nowrap px-6 py-5 text-slate-400">

                      {new Date(
                        assignment.assignedAt,
                      ).toLocaleDateString()}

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
