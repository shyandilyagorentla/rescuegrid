import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  LoaderCircle,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react'

import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { responderNavigation } from './responderNavigation'

import {
  getMyAssignments,
  startMission,
  resolveMission,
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
  MissionUpdateStatus,
} from '../../types/assignment'

type MissionMode = 'ALL' | 'ACTIVE' | 'COMPLETED'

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

const pageTitles: Record<MissionMode, string> = {
  ALL: 'My Assignments',
  ACTIVE: 'Active Missions',
  COMPLETED: 'Completed Missions',
}

const pageDescriptions: Record<MissionMode, string> = {
  ALL: 'View and manage all your assigned emergency missions.',
  ACTIVE: 'Start assigned missions and manage ongoing response operations.',
  COMPLETED: 'Review resolved and closed emergency response missions.',
}

const inputClass =
  'rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm text-slate-300 outline-none focus:border-emerald-400'

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

export default function ResponderMissionsPage({
  mode = 'ALL',
}: {
  mode?: MissionMode
}) {
  const [assignments, setAssignments] =
    useState<IncidentAssignmentResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  const [search, setSearch] = useState('')

  const [severity, setSeverity] =
    useState<IncidentSeverity | 'ALL'>('ALL')

  const [status, setStatus] =
    useState<IncidentStatus | 'ALL'>('ALL')

  const [updatingId, setUpdatingId] =
    useState<number | null>(null)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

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

        uniqueRecords.sort(
          (a, b) =>
            new Date(b.assignedAt).getTime() -
            new Date(a.assignedAt).getTime(),
        )

        setAssignments(uniqueRecords)
        setError('')
      } catch {
        if (active) {
          setError(
            'Unable to retrieve mission assignments.',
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
  }, [refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setActionError('')
    setRefreshKey((previous) => previous + 1)
  }

  const allowedStatuses: IncidentStatus[] =
    mode === 'ACTIVE'
      ? ['ASSIGNED', 'IN_PROGRESS']
      : mode === 'COMPLETED'
        ? ['RESOLVED', 'CLOSED']
        : ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']

  const modeAssignments = assignments.filter(
    (assignment) =>
      allowedStatuses.includes(assignment.status),
  )

  const query = search.trim().toLowerCase()

  const filteredAssignments = modeAssignments.filter(
    (assignment) => {
      const matchesSearch =
        assignment.incidentTitle.toLowerCase().includes(query) ||
        assignment.locationText.toLowerCase().includes(query) ||
        String(assignment.incidentId).includes(query) ||
        String(assignment.id).includes(query)

      const matchesSeverity =
        severity === 'ALL' ||
        assignment.severity === severity

      const matchesStatus =
        status === 'ALL' ||
        assignment.status === status

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus
      )
    },
  )

  async function handleMissionUpdate(
    assignment: IncidentAssignmentResponse,
    nextStatus: MissionUpdateStatus,
  ) {
    if (updatingId !== null || loading) return

    const validTransition =
      (
        assignment.status === 'ASSIGNED' &&
        nextStatus === 'IN_PROGRESS'
      ) ||
      (
        assignment.status === 'IN_PROGRESS' &&
        nextStatus === 'RESOLVED'
      )

    if (!validTransition) return

    const action =
      nextStatus === 'IN_PROGRESS' ? 'start' : 'resolve'

    if (
      !window.confirm(
        `Are you sure you want to ${action} mission for incident #${assignment.incidentId}?`,
      )
    ) {
      return
    }

    setUpdatingId(assignment.id)
    setActionError('')
    setSuccess('')

    try {
      const result =
        nextStatus === 'IN_PROGRESS'
          ? await startMission(assignment.id)
          : await resolveMission(assignment.id)

      setAssignments((previous) =>
        previous.map((record) =>
          record.id === assignment.id
            ? { ...record, status: result.status }
            : record,
        ),
      )

      setSuccess(
        nextStatus === 'IN_PROGRESS'
          ? `Mission for incident #${assignment.incidentId} started successfully.`
          : `Mission for incident #${assignment.incidentId} resolved successfully.`,
      )

      refresh()
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const responseStatus = err.response?.status

        if (responseStatus === 409) {
          setActionError(
            'The mission status may have changed. Refresh before retrying.',
          )
        } else if (responseStatus === 403) {
          setActionError(
            'You are not authorized to update this mission.',
          )
        } else if (responseStatus === 401) {
          setActionError(
            'Your session has expired. Please sign in again.',
          )
        } else {
          setActionError(
            'Mission update could not be confirmed. Refresh before retrying.',
          )
        }
      } else {
        setActionError('An unexpected error occurred.')
      }
    } finally {
      setUpdatingId(null)
    }
  }

  function clearFilters() {
    setSearch('')
    setSeverity('ALL')
    setStatus('ALL')
  }

  const busy = updatingId !== null

  return (
    <DashboardLayout
      title={pageTitles[mode]}
      description={pageDescriptions[mode]}
      navigation={responderNavigation}
    >
      {success && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-400"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          <AlertCircle size={20} />
          {actionError}
        </div>
      )}

      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <div>
          <h2 className="flex items-center gap-3 font-semibold">
            <Truck
              size={22}
              className="text-emerald-400"
            />
            Mission Operations
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {loading || error
              ? 'Emergency response assignments'
              : `${modeAssignments.length} matching missions`}
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading || busy}
          className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>

      </section>

      <section className="mb-6 rounded-2xl border border-white/10 bg-[#111a2b] p-5">

        <div className="grid gap-4 lg:grid-cols-[1fr_180px_180px_auto]">

          <div className="relative">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              aria-label="Search missions"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search missions..."
              className={`${inputClass} w-full pl-11`}
            />

          </div>

          <select
            aria-label="Filter by mission status"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value as IncidentStatus | 'ALL',
              )
            }
            className={inputClass}
          >
            <option value="ALL">All statuses</option>

            {allowedStatuses.map((value) => (
              <option key={value} value={value}>
                {INCIDENT_STATUS_LABELS[value]}
              </option>
            ))}

          </select>

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(event) =>
              setSeverity(
                event.target.value as IncidentSeverity | 'ALL',
              )
            }
            className={inputClass}
          >
            <option value="ALL">All severities</option>

            {Object.entries(INCIDENT_SEVERITY_LABELS).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}

          </select>

          <button
            type="button"
            onClick={clearFilters}
            className="rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-400 hover:text-white"
          >
            Clear
          </button>

        </div>
      </section>

      {loading ? (
        <div className="flex flex-col items-center gap-4 py-24">

          <LoaderCircle
            size={34}
            className="animate-spin text-emerald-400"
          />

          <p className="text-sm text-slate-400">
            Loading missions...
          </p>

        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl bg-rose-400/10 p-5 text-sm text-rose-400"
        >
          {error}

          <button
            type="button"
            onClick={refresh}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#111a2b] p-16 text-center">

          <ClipboardList
            size={42}
            className="mx-auto mb-5 text-emerald-400"
          />

          <h3 className="text-lg font-semibold">
            No matching missions
          </h3>

          <p className="mt-3 text-sm text-slate-400">
            {modeAssignments.length === 0
              ? 'Missions will appear when they match this workspace.'
              : 'Try adjusting your search or filters.'}
          </p>

        </div>
      ) : (
        <>
          <p className="mb-4 text-xs text-slate-500">
            Showing {filteredAssignments.length} of {modeAssignments.length} missions
          </p>

          <div className="grid gap-6 xl:grid-cols-2">

            {filteredAssignments.map((assignment) => (
              <article
                key={assignment.id}
                className="rounded-2xl border border-white/10 bg-[#111a2b] p-6 transition hover:border-white/20"
              >

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <p className="text-xs font-medium tracking-wider text-slate-500">
                    INCIDENT #{assignment.incidentId}
                  </p>

                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[assignment.status]}`}>
                    {INCIDENT_STATUS_LABELS[assignment.status]}
                  </span>

                </div>

                <h3 className="mt-4 break-words text-xl font-bold">
                  {assignment.incidentTitle}
                </h3>

                <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">

                  <MapPin
                    size={18}
                    className="shrink-0 text-emerald-400"
                  />

                  {assignment.locationText}

                </p>

                <div className="mt-5">

                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${severityStyles[assignment.severity]}`}>
                    {INCIDENT_SEVERITY_LABELS[assignment.severity]} severity
                  </span>

                </div>

                <dl className="mt-6 space-y-4 rounded-xl bg-[#070d18] p-4 text-sm">

                  {[
                    ['Assignment ID', `#${assignment.id}`],
                    ['Responder', assignment.responderName],
                    ['Assigned by', `User #${assignment.assignedById}`],
                    ['Assigned at', formatDate(assignment.assignedAt)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex flex-wrap justify-between gap-3"
                    >
                      <dt className="text-slate-500">
                        {label}
                      </dt>

                      <dd className="font-medium text-slate-300">
                        {value}
                      </dd>
                    </div>
                  ))}

                </dl>

                <div className="mt-6 border-t border-white/10 pt-6">

                  {assignment.status === 'ASSIGNED' && (
                    <>
                      <p className="mb-4 flex items-center gap-2 text-xs text-slate-400">
                        <Clock size={15} />
                        Awaiting responder action
                      </p>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleMissionUpdate(
                            assignment,
                            'IN_PROGRESS',
                          )
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
                      >
                        {updatingId === assignment.id ? (
                          <LoaderCircle
                            size={18}
                            className="animate-spin"
                          />
                        ) : (
                          <Play size={18} />
                        )}

                        {updatingId === assignment.id
                          ? 'Starting mission...'
                          : 'Start Mission'}

                      </button>
                    </>
                  )}

                  {assignment.status === 'IN_PROGRESS' && (
                    <>
                      <p className="mb-4 flex items-center gap-2 text-xs text-amber-400">

                        <Activity size={16} />

                        Emergency response in progress

                      </p>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleMissionUpdate(
                            assignment,
                            'RESOLVED',
                          )
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
                      >
                        {updatingId === assignment.id ? (
                          <LoaderCircle
                            size={18}
                            className="animate-spin"
                          />
                        ) : (
                          <CheckCircle2 size={18} />
                        )}

                        {updatingId === assignment.id
                          ? 'Resolving mission...'
                          : 'Resolve Mission'}

                      </button>
                    </>
                  )}

                  {assignment.status === 'RESOLVED' && (
                    <div className="flex items-center gap-3 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-400">

                      <CheckCircle2
                        size={20}
                        className="shrink-0"
                      />

                      Mission resolved. Awaiting coordinator closure.

                    </div>
                  )}

                  {assignment.status === 'CLOSED' && (
                    <div className="flex items-center gap-3 rounded-xl bg-slate-400/10 p-4 text-sm text-slate-400">

                      <CheckCircle2
                        size={20}
                        className="shrink-0"
                      />

                      Mission completed and incident closed.

                    </div>
                  )}

                </div>

              </article>
            ))}

          </div>
        </>
      )}

    </DashboardLayout>
  )
}
