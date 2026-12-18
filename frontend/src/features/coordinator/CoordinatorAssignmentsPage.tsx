import { useEffect, useState } from 'react'

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LoaderCircle,
  MapPin,
  RefreshCw,
  UsersRound,
} from 'lucide-react'

import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { coordinatorNavigation } from './coordinatorNavigation'

import {
  getCoordinatorIncidents,
  assignIncident,
  getIncidentAssignment,
} from '../../services/coordinatorService'

import {
  getAvailableResponders,
} from '../../services/responderDirectoryService'

import type {
  ResponderSummaryResponse,
} from '../../services/responderDirectoryService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentPageResponse,
} from '../../types/incident'

import type {
  IncidentAssignmentResponse,
} from '../../types/assignment'

const assignmentStatuses: IncidentStatus[] = [
  'VERIFIED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
]

const buttonClass =
  'flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm text-white outline-none focus:border-emerald-400'

function AssignmentDetails({
  incidentId,
}: {
  incidentId: number
}) {
  const [assignment, setAssignment] =
    useState<IncidentAssignmentResponse | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadAssignment() {
      try {
        const result =
          await getIncidentAssignment(incidentId)

        if (active) {
          setAssignment(result)
        }
      } catch (err) {
        if (active) {
          setError(
            axios.isAxiosError(err) &&
            err.response?.status === 404
              ? 'No assignment record found.'
              : 'Unable to retrieve assignment details.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadAssignment()

    return () => {
      active = false
    }
  }, [incidentId])

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <UsersRound
          size={20}
          className="text-emerald-400"
        />
        Assignment Details
      </h3>

      {loading ? (
        <LoaderCircle
          size={24}
          className="mt-5 animate-spin text-emerald-400"
        />
      ) : error ? (
        <p className="mt-5 text-sm text-rose-400">
          {error}
        </p>
      ) : assignment ? (
        <dl className="mt-6 space-y-4 text-sm">
          {[
            ['Assignment ID', `#${assignment.id}`],
            ['Responder', assignment.responderName],
            ['Responder ID', `#${assignment.responderId}`],
            ['Assigned by', `User #${assignment.assignedById}`],
            ['Status', INCIDENT_STATUS_LABELS[assignment.status]],
            ['Assigned at', new Date(assignment.assignedAt).toLocaleString()],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex flex-wrap justify-between gap-3 border-b border-white/5 pb-3"
            >
              <dt className="text-slate-400">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}

export default function CoordinatorAssignmentsPage() {
  const [data, setData] =
    useState<IncidentPageResponse | null>(null)

  const [responders, setResponders] =
    useState<ResponderSummaryResponse[]>([])

  const [status, setStatus] =
    useState<IncidentStatus>('VERIFIED')

  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const [responderId, setResponderId] = useState('')

  const [loading, setLoading] = useState(true)
  const [loadingResponders, setLoadingResponders] =
    useState(true)

  const [assigning, setAssigning] = useState(false)

  const [error, setError] = useState('')
  const [directoryError, setDirectoryError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const pageSize = 10

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const result = await getCoordinatorIncidents({
          status,
          page,
          size: pageSize,
        })

        if (active) {
          setData(result)
          setError('')
        }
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

  useEffect(() => {
    let active = true

    async function loadResponders() {
      try {
        const result = await getAvailableResponders()

        if (active) {
          setResponders(result)
          setDirectoryError('')
        }
      } catch {
        if (active) {
          setResponders([])
          setDirectoryError(
            'Unable to retrieve enabled responders.',
          )
        }
      } finally {
        if (active) setLoadingResponders(false)
      }
    }

    void loadResponders()

    return () => {
      active = false
    }
  }, [refreshKey])

  const selectedIncident = data?.content.find(
    (incident) => incident.id === selectedId,
  )

  function clearSelection() {
    setSelectedId(null)
    setResponderId('')
    setActionError('')
  }

  function refresh() {
    clearSelection()
    setLoading(true)
    setLoadingResponders(true)
    setError('')
    setDirectoryError('')
    setRefreshKey((previous) => previous + 1)
  }

  function changeStatus(nextStatus: IncidentStatus) {
    if (nextStatus === status) return

    clearSelection()
    setStatus(nextStatus)
    setPage(0)
    setLoading(true)
    setError('')
  }

  function changePage(nextPage: number) {
    clearSelection()
    setPage(nextPage)
    setLoading(true)
    setError('')
  }

  async function handleAssignment(
    incident: IncidentResponse,
  ) {
    if (assigning || incident.status !== 'VERIFIED') {
      return
    }

    const responder = responders.find(
      (item) => String(item.id) === responderId,
    )

    if (!responder) {
      setActionError('Please select a valid responder.')
      return
    }

    if (
      !window.confirm(
        `Assign incident #${incident.id} to ${responder.fullName}?`,
      )
    ) {
      return
    }

    setAssigning(true)
    setActionError('')
    setSuccess('')

    try {
      const assignment = await assignIncident(
        incident.id,
        responder.id,
      )

      setSuccess(
        `Incident #${assignment.incidentId} successfully assigned to ${assignment.responderName}.`,
      )

      setPage(0)
      refresh()
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const responseStatus = err.response?.status

        if (responseStatus === 409) {
          setActionError(
            'This incident may already be assigned. Refresh before retrying.',
          )
        } else if (responseStatus === 400) {
          setActionError(
            'The selected responder may be invalid or disabled.',
          )
        } else if (responseStatus === 403) {
          setActionError(
            'You are not authorized to assign incidents.',
          )
        } else if (responseStatus === 401) {
          setActionError(
            'Your session has expired. Please sign in again.',
          )
        } else {
          setActionError(
            'Assignment could not be confirmed. Refresh before retrying.',
          )
        }
      } else {
        setActionError('An unexpected error occurred.')
      }
    } finally {
      setAssigning(false)
    }
  }

  return (
    <DashboardLayout
      title="Responder Assignments"
      description="Allocate verified incidents and monitor responder assignments."
      navigation={coordinatorNavigation}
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
          className="mb-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          {actionError}
        </div>
      )}

      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111a2b] p-6">
        <div>
          <h2 className="font-semibold">
            Assignment Management
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {loading || error
              ? 'Incident records'
              : `${data?.totalElements ?? 0} matching incidents`}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Filter incidents by status"
            value={status}
            disabled={assigning}
            onChange={(event) =>
              changeStatus(event.target.value as IncidentStatus)
            }
            className="rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm outline-none"
          >
            {assignmentStatuses.map((value) => (
              <option key={value} value={value}>
                {value === 'VERIFIED'
                  ? 'Awaiting Assignment'
                  : INCIDENT_STATUS_LABELS[value]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={refresh}
            disabled={loading || assigning}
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
          className="rounded-xl bg-rose-400/10 p-5 text-sm text-rose-400"
        >
          {error}
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">

          <section className="space-y-4">

            {data?.content.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#111a2b] p-12 text-center">
                <ClipboardList
                  size={40}
                  className="mx-auto mb-4 text-emerald-400"
                />

                <h3 className="font-semibold">
                  No matching incidents
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  No incidents match the selected status.
                </p>
              </div>
            )}

            {data?.content.map((incident) => (
              <button
                key={incident.id}
                type="button"
                disabled={assigning}
                aria-pressed={selectedId === incident.id}
                onClick={() => {
                  setSelectedId(incident.id)
                  setResponderId('')
                  setActionError('')
                }}
                className={`w-full rounded-2xl border bg-[#111a2b] p-6 text-left transition hover:border-emerald-400/40 ${
                  selectedId === incident.id
                    ? 'border-emerald-400/50'
                    : 'border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    INCIDENT #{incident.id}
                  </span>

                  <span className="rounded-full bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-400">
                    {INCIDENT_STATUS_LABELS[incident.status]}
                  </span>
                </div>

                <h3 className="mt-3 break-words text-lg font-semibold">
                  {incident.title}
                </h3>

                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">
                  {incident.description}
                </p>

                <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
                  <MapPin size={16} className="shrink-0" />
                  {incident.locationText}
                </p>

                <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-white/5 pt-4 text-xs">
                  <span className="text-amber-400">
                    {INCIDENT_SEVERITY_LABELS[incident.severity]} severity
                  </span>

                  <span className="font-semibold text-emerald-400">
                    {incident.status === 'VERIFIED'
                      ? 'Assign responder'
                      : 'View assignment'}
                  </span>
                </div>
              </button>
            ))}

            {data && (data.totalPages > 1 || page > 0) && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111a2b] p-4">
                <button
                  type="button"
                  onClick={() => changePage(page - 1)}
                  disabled={page === 0 || assigning}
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
                  onClick={() => changePage(page + 1)}
                  disabled={
                    page + 1 >= data.totalPages || assigning
                  }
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
              <>
                <section className="rounded-2xl border border-white/10 bg-[#111a2b] p-6">

                  <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                    Incident #{selectedIncident.id}
                  </p>

                  <h2 className="mt-4 break-words text-xl font-bold">
                    {selectedIncident.title}
                  </h2>

                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-400">
                    {selectedIncident.description}
                  </p>

                  <div className="mt-5 space-y-4 rounded-xl bg-[#070d18] p-4 text-sm">
                    {[
                      ['Location', selectedIncident.locationText],
                      ['Severity', INCIDENT_SEVERITY_LABELS[selectedIncident.severity]],
                      ['Status', INCIDENT_STATUS_LABELS[selectedIncident.status]],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-xs text-slate-500">
                          {label}
                        </p>

                        <p className="mt-1 break-words">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {selectedIncident.status === 'VERIFIED' && (
                    <div className="mt-7 border-t border-white/10 pt-6">

                      <h3 className="flex items-center gap-2 font-semibold">
                        <UsersRound
                          size={20}
                          className="text-emerald-400"
                        />
                        Assign Responder
                      </h3>

                      {loadingResponders ? (
                        <p className="mt-5 flex items-center gap-2 text-sm text-slate-400">
                          <LoaderCircle
                            size={18}
                            className="animate-spin"
                          />
                          Loading responders...
                        </p>
                      ) : directoryError ? (
                        <p
                          role="alert"
                          className="mt-5 text-sm text-rose-400"
                        >
                          {directoryError}
                        </p>
                      ) : responders.length === 0 ? (
                        <div className="mt-5 rounded-xl bg-amber-400/10 p-4 text-sm text-amber-400">
                          No enabled responders are available.
                        </div>
                      ) : (
                        <>
                          <label
                            htmlFor="responder"
                            className="mb-3 mt-5 block text-sm text-slate-400"
                          >
                            Select responder
                          </label>

                          <select
                            id="responder"
                            value={responderId}
                            disabled={assigning}
                            onChange={(event) =>
                              setResponderId(event.target.value)
                            }
                            className={inputClass}
                          >
                            <option value="">
                              Choose a responder
                            </option>

                            {responders.map((responder) => (
                              <option
                                key={responder.id}
                                value={responder.id}
                              >
                                {responder.fullName} (#{responder.id})
                              </option>
                            ))}
                          </select>

                          <p className="mt-3 text-xs text-slate-500">
                            {responders.length} enabled responder accounts
                          </p>

                          <button
                            type="button"
                            disabled={
                              assigning ||
                              !responderId ||
                              loadingResponders
                            }
                            onClick={() =>
                              void handleAssignment(selectedIncident)
                            }
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50"
                          >
                            {assigning ? (
                              <LoaderCircle
                                size={18}
                                className="animate-spin"
                              />
                            ) : (
                              <UsersRound size={18} />
                            )}

                            {assigning
                              ? 'Assigning responder...'
                              : 'Assign Responder'}
                          </button>
                        </>
                      )}

                    </div>
                  )}

                </section>

                {selectedIncident.status !== 'VERIFIED' && (
                  <AssignmentDetails
                    key={`${selectedIncident.id}-${refreshKey}`}
                    incidentId={selectedIncident.id}
                  />
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
                <AlertCircle
                  size={35}
                  className="mx-auto mb-4 text-slate-600"
                />

                <h3 className="font-semibold">
                  Select an incident
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Select an incident to assign a responder
                  or view its assignment details.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </DashboardLayout>
  )
}
