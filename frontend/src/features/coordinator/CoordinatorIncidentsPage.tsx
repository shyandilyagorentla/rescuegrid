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
  ShieldCheck,
  XCircle,
  X,
} from 'lucide-react'

import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { coordinatorNavigation } from './coordinatorNavigation'

import {
  getCoordinatorIncidents,
  reviewIncident,
  getIncidentReviewHistory,
} from '../../services/coordinatorService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentSeverity,
  IncidentPageResponse,
} from '../../types/incident'

import type {
  IncidentReviewDecision,
  IncidentReviewAuditResponse,
} from '../../types/coordinator'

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

const buttonClass =
  'flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50'

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

function ReviewHistory({
  incidentId,
}: {
  incidentId: number
}) {
  const [reviews, setReviews] =
    useState<IncidentReviewAuditResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadReviews() {
      try {
        const data = await getIncidentReviewHistory(incidentId)

        if (active) {
          setReviews(
            [...data].sort(
              (a, b) =>
                new Date(b.reviewedAt).getTime() -
                new Date(a.reviewedAt).getTime(),
            ),
          )
        }
      } catch {
        if (active) {
          setError('Unable to retrieve review history.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadReviews()

    return () => {
      active = false
    }
  }, [incidentId])

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

      <h3 className="text-lg font-semibold">
        Review History
      </h3>

      {loading ? (
        <LoaderCircle
          size={22}
          className="mt-5 animate-spin text-emerald-400"
        />
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-rose-400">
          {error}
        </p>
      ) : reviews.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No review decisions recorded.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-xl border border-white/5 bg-[#070d18] p-4"
            >
              <div className="flex items-center gap-2">
                {review.decision === 'VERIFY' ? (
                  <CheckCircle2
                    size={18}
                    className="text-emerald-400"
                  />
                ) : (
                  <XCircle
                    size={18}
                    className="text-rose-400"
                  />
                )}

                <p className="text-sm font-semibold">
                  {review.decision === 'VERIFY'
                    ? 'Incident verified'
                    : 'Incident rejected'}
                </p>
              </div>

              <p className="mt-3 text-xs text-slate-400">
                {INCIDENT_STATUS_LABELS[review.previousStatus]}
                {' → '}
                {INCIDENT_STATUS_LABELS[review.newStatus]}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Reviewer #{review.reviewerId}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {formatDate(review.reviewedAt)}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

interface CoordinatorIncidentsPageProps {
  pendingOnly?: boolean
}

export default function CoordinatorIncidentsPage({
  pendingOnly = false,
}: CoordinatorIncidentsPageProps) {
  const [data, setData] =
    useState<IncidentPageResponse | null>(null)

  const [status, setStatus] =
    useState<IncidentStatus | 'ALL'>(
      pendingOnly ? 'REPORTED' : 'ALL',
    )

  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const [loading, setLoading] = useState(true)
  const [reviewing, setReviewing] = useState(false)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const pageSize = 10

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const result = await getCoordinatorIncidents({
          page,
          size: pageSize,
          status: status === 'ALL' ? undefined : status,
        })

        if (active) {
          setData(result)
          setError('')
        }
      } catch {
        if (active) {
          setError('Unable to retrieve incident reports.')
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
  }, [page, status, refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setActionError('')
    setRefreshKey((previous) => previous + 1)
  }

  function changePage(nextPage: number) {
    setSelectedId(null)
    setLoading(true)
    setError('')
    setActionError('')
    setPage(nextPage)
  }

  function changeStatus(nextStatus: IncidentStatus | 'ALL') {
    setStatus(nextStatus)
    setPage(0)
    setSelectedId(null)
    setLoading(true)
    setError('')
    setActionError('')
  }

  const selectedIncident = data?.content.find(
    (incident) => incident.id === selectedId,
  )

  async function handleReview(
    incident: IncidentResponse,
    decision: IncidentReviewDecision,
  ) {
    if (reviewing || incident.status !== 'REPORTED') {
      return
    }

    const action =
      decision === 'VERIFY' ? 'verify' : 'reject'

    if (
      !window.confirm(
        `Are you sure you want to ${action} incident #${incident.id}?`,
      )
    ) {
      return
    }

    setReviewing(true)
    setActionError('')
    setSuccess('')

    try {
      const updated = await reviewIncident(
        incident.id,
        decision,
      )

      setSuccess(
        `Incident #${updated.id} successfully ${decision === 'VERIFY' ? 'verified' : 'rejected'}.`,
      )

      setSelectedId(null)
      setPage(0)
      refresh()
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const responseStatus = err.response?.status

        if (responseStatus === 409) {
          setActionError(
            'The incident status may have changed. Refresh before reviewing again.',
          )
        } else if (responseStatus === 403) {
          setActionError(
            'You are not authorized to review this incident.',
          )
        } else if (responseStatus === 401) {
          setActionError(
            'Your session has expired. Please sign in again.',
          )
        } else {
          setActionError(
            'Review could not be confirmed. Refresh the incident list before retrying.',
          )
        }
      } else {
        setActionError('An unexpected error occurred.')
      }
    } finally {
      setReviewing(false)
    }
  }

  return (
    <DashboardLayout
      title={pendingOnly ? 'Pending Reviews' : 'All Incidents'}
      description={
        pendingOnly
          ? 'Review incoming citizen emergency reports.'
          : 'Monitor and manage emergency incident reports.'
      }
      navigation={coordinatorNavigation}
    >
      {success && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300"
        >
          <CheckCircle2 size={20} />
          <span className="flex-1">{success}</span>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccess('')}
          >
            <X size={18} />
          </button>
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

      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111a2b] p-5">

        <div>
          <p className="text-sm font-semibold">
            Incident Reports
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {loading || error
              ? 'Retrieving incident records'
              : `${data?.totalElements ?? 0} matching incidents`}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          {!pendingOnly && (
            <select
              aria-label="Filter by incident status"
              value={status}
              disabled={reviewing}
              onChange={(event) =>
                changeStatus(
                  event.target.value as IncidentStatus | 'ALL',
                )
              }
              className="rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm text-slate-300 outline-none focus:border-emerald-400"
            >
              <option value="ALL">All statuses</option>

              {Object.entries(INCIDENT_STATUS_LABELS).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ),
              )}
            </select>
          )}

          <button
            type="button"
            onClick={refresh}
            disabled={loading || reviewing}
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
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">

          <section className="space-y-4">

            {data?.content.length === 0 ? (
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
            ) : (
              data?.content.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  disabled={reviewing}
                  aria-pressed={selectedId === incident.id}
                  onClick={() => {
                    setSelectedId(incident.id)
                    setActionError('')
                  }}
                  className={`w-full rounded-2xl border bg-[#111a2b] p-5 text-left transition hover:border-emerald-400/40 ${
                    selectedId === incident.id
                      ? 'border-emerald-400/50'
                      : 'border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-500">
                      INCIDENT #{incident.id}
                    </p>

                    <span className={`rounded-full px-3 py-1.5 text-xs ${statusStyles[incident.status]}`}>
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

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                    <span className={`rounded-full px-3 py-1.5 text-xs ${severityStyles[incident.severity]}`}>
                      {INCIDENT_SEVERITY_LABELS[incident.severity]}
                    </span>

                    <span className="text-xs text-slate-500">
                      {formatDate(incident.createdAt)}
                    </span>

                    <span className="text-xs font-semibold text-emerald-400">
                      View details
                    </span>
                  </div>
                </button>
              ))
            )}

            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111a2b] p-4">

                <button
                  type="button"
                  disabled={page === 0 || reviewing}
                  onClick={() => changePage(page - 1)}
                  className={buttonClass}
                >
                  <ChevronLeft size={18} />
                  Previous
                </button>

                <span className="text-xs text-slate-400">
                  Page {page + 1} of {data.totalPages}
                </span>

                <button
                  type="button"
                  disabled={
                    page + 1 >= data.totalPages ||
                    reviewing
                  }
                  onClick={() => changePage(page + 1)}
                  className={buttonClass}
                >
                  Next
                  <ChevronRight size={18} />
                </button>

              </div>
            )}

          </section>

          <aside className="min-w-0">

            {selectedIncident ? (
              <>
                <section className="rounded-2xl border border-white/10 bg-[#111a2b] p-6">

                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                      Incident #{selectedIncident.id}
                    </p>

                    <button
                      type="button"
                      aria-label="Close details"
                      disabled={reviewing}
                      onClick={() => setSelectedId(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <h2 className="mt-4 break-words text-xl font-bold">
                    {selectedIncident.title}
                  </h2>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className={`rounded-full px-3 py-1.5 text-xs ${statusStyles[selectedIncident.status]}`}>
                      {INCIDENT_STATUS_LABELS[selectedIncident.status]}
                    </span>

                    <span className={`rounded-full px-3 py-1.5 text-xs ${severityStyles[selectedIncident.severity]}`}>
                      {INCIDENT_SEVERITY_LABELS[selectedIncident.severity]}
                    </span>
                  </div>

                  <div className="mt-6 space-y-5 text-sm">

                    {[
                      ['Description', selectedIncident.description],
                      ['Location', selectedIncident.locationText],
                      ['Reported by', `User #${selectedIncident.reportedById}`],
                      ['Reported at', formatDate(selectedIncident.createdAt)],
                      ['Last updated', formatDate(selectedIncident.updatedAt)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="mb-2 text-xs uppercase text-slate-500">
                          {label}
                        </p>
                        <p className="whitespace-pre-wrap break-words leading-6 text-slate-300">
                          {value}
                        </p>
                      </div>
                    ))}

                    {selectedIncident.latitude !== null &&
                      selectedIncident.longitude !== null && (
                        <div>
                          <p className="mb-2 text-xs uppercase text-slate-500">
                            GPS coordinates
                          </p>
                          <p className="text-slate-300">
                            {selectedIncident.latitude}, {selectedIncident.longitude}
                          </p>
                        </div>
                      )}

                  </div>

                  {selectedIncident.status === 'REPORTED' && (
                    <div className="mt-7 border-t border-white/10 pt-6">

                      <h3 className="font-semibold">
                        Review Decision
                      </h3>

                      <p className="mt-2 text-xs leading-5 text-slate-400">
                        Verify valid emergency reports or reject invalid reports.
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3">

                        <button
                          type="button"
                          disabled={reviewing}
                          onClick={() =>
                            void handleReview(
                              selectedIncident,
                              'VERIFY',
                            )
                          }
                          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
                        >
                          <ShieldCheck size={18} />
                          Verify
                        </button>

                        <button
                          type="button"
                          disabled={reviewing}
                          onClick={() =>
                            void handleReview(
                              selectedIncident,
                              'REJECT',
                            )
                          }
                          className="flex items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-400 hover:bg-rose-400/20 disabled:opacity-50"
                        >
                          <XCircle size={18} />
                          Reject
                        </button>

                      </div>

                      {reviewing && (
                        <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                          <LoaderCircle
                            size={16}
                            className="animate-spin"
                          />
                          Submitting review...
                        </p>
                      )}

                    </div>
                  )}

                </section>

                <ReviewHistory
                  key={`${selectedIncident.id}-${refreshKey}`}
                  incidentId={selectedIncident.id}
                />
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">

                <ClipboardList
                  size={36}
                  className="mx-auto mb-4 text-slate-600"
                />

                <h3 className="font-semibold">
                  Select an incident
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  View incident information, review decisions
                  and audit history.
                </p>

              </div>
            )}

          </aside>

        </div>
      )}

    </DashboardLayout>
  )
}
