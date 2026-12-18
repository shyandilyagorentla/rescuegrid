import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'

import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { coordinatorNavigation } from './coordinatorNavigation'

import {
  getCoordinatorIncidents,
  getIncidentAssignment,
  getCoordinatorIncidentHistory,
  closeIncident,
} from '../../services/coordinatorService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentPageResponse,
  IncidentStatusHistoryResponse,
} from '../../types/incident'

import type {
  IncidentAssignmentResponse,
} from '../../types/assignment'

type OperationsMode = 'MISSIONS' | 'RESOLVED'

const statusStyles: Record<IncidentStatus, string> = {
  REPORTED: 'bg-blue-400/10 text-blue-400',
  VERIFIED: 'bg-cyan-400/10 text-cyan-400',
  ASSIGNED: 'bg-violet-400/10 text-violet-400',
  IN_PROGRESS: 'bg-amber-400/10 text-amber-400',
  RESOLVED: 'bg-emerald-400/10 text-emerald-400',
  CLOSED: 'bg-slate-400/10 text-slate-400',
  REJECTED: 'bg-rose-400/10 text-rose-400',
}

const panelClass =
  'rounded-2xl border border-white/10 bg-[#111a2b] p-6'

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50'

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

function OperationDetails({
  incident,
  closing,
  onClose,
}: {
  incident: IncidentResponse
  closing: boolean
  onClose: () => void
}) {
  const [assignment, setAssignment] =
    useState<IncidentAssignmentResponse | null>(null)

  const [history, setHistory] =
    useState<IncidentStatusHistoryResponse[]>([])

  const [loading, setLoading] = useState(true)

  const [assignmentError, setAssignmentError] =
    useState('')

  const [historyError, setHistoryError] =
    useState('')

  useEffect(() => {
    let active = true

    async function loadDetails() {
      const [assignmentResult, historyResult] =
        await Promise.allSettled([
          getIncidentAssignment(incident.id),
          getCoordinatorIncidentHistory(incident.id),
        ])

      if (!active) return

      if (assignmentResult.status === 'fulfilled') {
        setAssignment(assignmentResult.value)
      } else {
        setAssignmentError(
          'Unable to retrieve responder assignment.',
        )
      }

      if (historyResult.status === 'fulfilled') {
        setHistory(
          [...historyResult.value].sort(
            (a, b) =>
              new Date(a.changedAt).getTime() -
                new Date(b.changedAt).getTime() ||
              a.id - b.id,
          ),
        )
      } else {
        setHistoryError(
          'Unable to retrieve incident history.',
        )
      }

      setLoading(false)
    }

    void loadDetails()

    return () => {
      active = false
    }
  }, [incident.id])

  return (
    <div className="space-y-6">

      <section className={panelClass}>

        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
          Incident #{incident.id}
        </p>

        <h2 className="mt-4 break-words text-xl font-bold">
          {incident.title}
        </h2>

        <div className="mt-4 flex flex-wrap gap-3">

          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[incident.status]}`}>
            {INCIDENT_STATUS_LABELS[incident.status]}
          </span>

          <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            {INCIDENT_SEVERITY_LABELS[incident.severity]}
          </span>

        </div>

        <dl className="mt-6 space-y-5 text-sm">

          {[
            ['Description', incident.description],
            ['Location', incident.locationText],
            ['Reported at', formatDate(incident.createdAt)],
            ['Last updated', formatDate(incident.updatedAt)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="mb-2 text-xs uppercase text-slate-500">
                {label}
              </dt>

              <dd className="whitespace-pre-wrap break-words leading-6 text-slate-300">
                {value}
              </dd>
            </div>
          ))}

        </dl>

        {incident.status === 'RESOLVED' && (
          <div className="mt-7 border-t border-white/10 pt-6">

            <h3 className="font-semibold">
              Final Incident Closure
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Review the resolved incident before
              completing the emergency response lifecycle.
            </p>

            <button
              type="button"
              disabled={closing || loading}
              onClick={onClose}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              {closing ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <ShieldCheck size={18} />
              )}

              {closing ? 'Closing incident...' : 'Close Incident'}
            </button>

          </div>
        )}

        {incident.status === 'CLOSED' && (
          <div className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-400">
            <CheckCircle2 size={20} />
            This incident has been closed.
          </div>
        )}

      </section>

      <section className={panelClass}>

        <h3 className="flex items-center gap-3 text-lg font-semibold">
          <UsersRound
            size={21}
            className="text-emerald-400"
          />
          Assigned Responder
        </h3>

        {loading ? (
          <LoaderCircle
            size={24}
            className="mt-5 animate-spin text-emerald-400"
          />
        ) : assignmentError ? (
          <p role="alert" className="mt-4 text-sm text-rose-400">
            {assignmentError}
          </p>
        ) : assignment ? (
          <dl className="mt-5 space-y-4 text-sm">

            {[
              ['Responder', assignment.responderName],
              ['Responder ID', `#${assignment.responderId}`],
              ['Assignment ID', `#${assignment.id}`],
              ['Assigned by', `User #${assignment.assignedById}`],
              ['Assigned at', formatDate(assignment.assignedAt)],
              ['Current status', INCIDENT_STATUS_LABELS[assignment.status]],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap justify-between gap-3 border-b border-white/5 pb-3"
              >
                <dt className="text-slate-400">
                  {label}
                </dt>

                <dd className="font-medium">
                  {value}
                </dd>
              </div>
            ))}

          </dl>
        ) : null}

      </section>

      <section className={panelClass}>

        <h3 className="flex items-center gap-3 text-lg font-semibold">
          <Activity
            size={21}
            className="text-emerald-400"
          />
          Incident Timeline
        </h3>

        {loading ? (
          <LoaderCircle
            size={24}
            className="mt-5 animate-spin text-emerald-400"
          />
        ) : historyError ? (
          <p role="alert" className="mt-4 text-sm text-rose-400">
            {historyError}
          </p>
        ) : history.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No status history available.
          </p>
        ) : (
          <div className="mt-6">

            {history.map((event, index) => (
              <div
                key={event.id}
                className="relative flex gap-4 pb-6 last:pb-0"
              >

                {index < history.length - 1 && (
                  <div className="absolute bottom-0 left-[19px] top-10 w-px bg-white/10" />
                )}

                <div className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${statusStyles[event.newStatus]}`}>
                  <CheckCircle2 size={19} />
                </div>

                <div className="flex-1 rounded-xl border border-white/5 bg-[#070d18] p-4">

                  <p className="text-sm font-semibold">
                    {INCIDENT_STATUS_LABELS[event.newStatus]}
                  </p>

                  {event.previousStatus && (
                    <p className="mt-2 text-xs text-slate-400">
                      {INCIDENT_STATUS_LABELS[event.previousStatus]}
                      {' → '}
                      {INCIDENT_STATUS_LABELS[event.newStatus]}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-500">
                    Updated by user #{event.changedById}
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <Clock size={13} />
                    {formatDate(event.changedAt)}
                  </p>

                </div>
              </div>
            ))}

          </div>
        )}

      </section>

    </div>
  )
}

export default function CoordinatorOperationsPage({
  mode,
}: {
  mode: OperationsMode
}) {
  const isMissionMode = mode === 'MISSIONS'

  const allowedStatuses: IncidentStatus[] =
    isMissionMode
      ? ['ASSIGNED', 'IN_PROGRESS']
      : ['RESOLVED', 'CLOSED']

  const [status, setStatus] =
    useState<IncidentStatus>(
      isMissionMode ? 'IN_PROGRESS' : 'RESOLVED',
    )

  const [data, setData] =
    useState<IncidentPageResponse | null>(null)

  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const [loading, setLoading] = useState(true)
  const [closing, setClosing] = useState(false)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const result = await getCoordinatorIncidents({
          status,
          page,
          size: 10,
        })

        if (!active) return

        setData(result)
        setError('')
      } catch {
        if (active) {
          setError('Unable to retrieve incident records.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadIncidents()

    return () => {
      active = false
    }
  }, [status, page, refreshKey])

  const selectedIncident = data?.content.find(
    (incident) => incident.id === selectedId,
  )

  function refresh() {
    setLoading(true)
    setError('')
    setActionError('')
    setRefreshKey((previous) => previous + 1)
  }

  function changeStatus(next: IncidentStatus) {
    if (next === status) return

    setStatus(next)
    setPage(0)
    setSelectedId(null)
    setSuccess('')
    setActionError('')
    setError('')
    setLoading(true)
  }

  function changePage(next: number) {
    setSelectedId(null)
    setPage(next)
    setActionError('')
    setError('')
    setLoading(true)
  }

  async function handleClose() {
    if (
      closing ||
      !selectedIncident ||
      selectedIncident.status !== 'RESOLVED'
    ) {
      return
    }

    if (
      !window.confirm(
        `Permanently close incident #${selectedIncident.id}?`,
      )
    ) {
      return
    }

    setClosing(true)
    setActionError('')
    setSuccess('')

    try {
      const updated = await closeIncident(
        selectedIncident.id,
      )

      setSuccess(
        `Incident #${updated.id} successfully closed.`,
      )

      setSelectedId(null)
      setPage(0)
      refresh()
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const responseStatus = err.response?.status

        if (responseStatus === 409) {
          setActionError(
            'The incident status has changed. Refresh before retrying.',
          )
        } else if (responseStatus === 403) {
          setActionError(
            'You are not authorized to close this incident.',
          )
        } else if (responseStatus === 401) {
          setActionError(
            'Your session has expired. Please sign in again.',
          )
        } else {
          setActionError(
            'Closure could not be confirmed. Refresh before retrying.',
          )
        }
      } else {
        setActionError('An unexpected error occurred.')
      }
    } finally {
      setClosing(false)
    }
  }

  return (
    <DashboardLayout
      title={
        isMissionMode
          ? 'Active Missions'
          : 'Resolved Incidents'
      }
      description={
        isMissionMode
          ? 'Monitor assigned responders and ongoing rescue operations.'
          : 'Review resolved emergencies and complete incident closure.'
      }
      navigation={coordinatorNavigation}
    >

      {success && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-400"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          {actionError}
        </div>
      )}

      <section className={`${panelClass} mb-6 flex flex-wrap items-center justify-between gap-4`}>

        <div>
          <h2 className="font-semibold">
            {isMissionMode
              ? 'Mission Monitoring'
              : 'Closure Management'}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {loading || error
              ? 'Incident records'
              : `${data?.totalElements ?? 0} matching incidents`}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <select
            aria-label="Filter incident status"
            value={status}
            disabled={closing}
            onChange={(event) =>
              changeStatus(
                event.target.value as IncidentStatus,
              )
            }
            className="rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm outline-none"
          >
            {allowedStatuses.map((value) => (
              <option key={value} value={value}>
                {INCIDENT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || closing}
            className={buttonClass}
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>

        </div>

      </section>

      {loading ? (
        <div className="flex justify-center py-24">
          <LoaderCircle
            size={34}
            className="animate-spin text-emerald-400"
          />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-rose-400/10 p-5 text-sm text-rose-400"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,440px)]">

          <section className="space-y-4">

            {data?.content.length === 0 && (
              <div className={`${panelClass} py-16 text-center`}>

                <ClipboardList
                  size={40}
                  className="mx-auto mb-4 text-emerald-400"
                />

                <h3 className="font-semibold">
                  No matching incidents
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Incidents will appear when their status matches this filter.
                </p>

              </div>
            )}

            {data?.content.map((incident) => (
              <button
                key={incident.id}
                type="button"
                disabled={closing}
                aria-pressed={selectedId === incident.id}
                onClick={() => {
                  setSelectedId(incident.id)
                  setActionError('')
                }}
                className={`w-full rounded-2xl border bg-[#111a2b] p-6 text-left transition hover:border-emerald-400/40 ${
                  selectedId === incident.id
                    ? 'border-emerald-400/50'
                    : 'border-white/10'
                }`}
              >

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <p className="text-xs text-slate-500">
                    INCIDENT #{incident.id}
                  </p>

                  <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[incident.status]}`}>
                    {INCIDENT_STATUS_LABELS[incident.status]}
                  </span>

                </div>

                <h3 className="mt-4 break-words text-lg font-semibold">
                  {incident.title}
                </h3>

                <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-400">
                  {incident.description}
                </p>

                <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
                  <MapPin size={16} className="shrink-0" />
                  {incident.locationText}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">

                  <span className="text-xs text-slate-400">
                    {INCIDENT_SEVERITY_LABELS[incident.severity]} severity
                  </span>

                  <span className="text-xs font-semibold text-emerald-400">
                    View operation details
                  </span>

                </div>

              </button>
            ))}

            {data && (data.totalPages > 1 || page > 0) && (
              <div className={`${panelClass} flex items-center justify-between gap-3`}>

                <button
                  type="button"
                  disabled={page === 0 || closing}
                  onClick={() => changePage(page - 1)}
                  className={buttonClass}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span className="text-xs text-slate-400">
                  Page {page + 1} of {Math.max(1, data.totalPages)}
                </span>

                <button
                  type="button"
                  disabled={
                    page + 1 >= data.totalPages || closing
                  }
                  onClick={() => changePage(page + 1)}
                  className={buttonClass}
                >
                  Next
                  <ChevronRight size={17} />
                </button>

              </div>
            )}

          </section>

          <aside className="min-w-0">

            {selectedIncident ? (
              <OperationDetails
                key={`${selectedIncident.id}-${refreshKey}`}
                incident={selectedIncident}
                closing={closing}
                onClose={() => void handleClose()}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">

                <Activity
                  size={36}
                  className="mx-auto mb-4 text-slate-600"
                />

                <h3 className="font-semibold">
                  Select an incident
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  View responder details, incident progress
                  and recorded status history.
                </p>

              </div>
            )}

          </aside>

        </div>
      )}

    </DashboardLayout>
  )
}
