import { useEffect, useState } from 'react'

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  LoaderCircle,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

import { Link } from 'react-router'

import DashboardLayout from '../../layouts/DashboardLayout'
import { citizenNavigation } from './citizenNavigation'

import {
  getMyIncidents,
  getIncidentHistory,
} from '../../services/incidentService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentResponse,
  IncidentStatus,
  IncidentSeverity,
  IncidentStatusHistoryResponse,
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

const inputClass =
  'rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm text-slate-300 outline-none focus:border-emerald-400/70'

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

function IncidentTimeline({
  incidentId,
}: {
  incidentId: number
}) {
  const [history, setHistory] =
    useState<IncidentStatusHistoryResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadHistory() {
      try {
        const data = await getIncidentHistory(incidentId)

        if (active) {
          setHistory(
            [...data].sort(
              (a, b) =>
                new Date(a.changedAt).getTime() -
                  new Date(b.changedAt).getTime() ||
                a.id - b.id,
            ),
          )
        }
      } catch {
        if (active) {
          setError('Unable to retrieve incident history.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadHistory()

    return () => {
      active = false
    }
  }, [incidentId, refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

      <div className="mb-6 flex items-center justify-between gap-4">
        <h3 className="text-lg font-semibold">
          Incident Timeline
        </h3>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh incident timeline"
          className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-3 py-6 text-sm text-slate-400">
          <LoaderCircle
            size={20}
            className="animate-spin text-emerald-400"
          />
          Loading timeline...
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      ) : history.length === 0 ? (
        <p className="text-sm text-slate-400">
          No timeline entries available.
        </p>
      ) : (
        <div>
          {history.map((event, index) => (
            <div
              key={event.id}
              className="relative flex gap-4 pb-7 last:pb-0"
            >
              {index !== history.length - 1 && (
                <div className="absolute bottom-0 left-[19px] top-10 w-px bg-white/10" />
              )}

              <div
                className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${statusStyles[event.newStatus]}`}
              >
                <CheckCircle2 size={19} />
              </div>

              <div className="flex-1 rounded-xl border border-white/5 bg-[#070d18] p-4">

                <p className="font-semibold">
                  {INCIDENT_STATUS_LABELS[event.newStatus]}
                </p>

                {event.previousStatus && (
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    {INCIDENT_STATUS_LABELS[event.previousStatus]}
                    <ArrowRight size={13} />
                    {INCIDENT_STATUS_LABELS[event.newStatus]}
                  </p>
                )}

                <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <Clock size={13} />
                  {formatDate(event.changedAt)}
                </p>

              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function MyIncidentsPage() {
  const [incidents, setIncidents] =
    useState<IncidentResponse[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [search, setSearch] = useState('')
  const [status, setStatus] =
    useState<IncidentStatus | 'ALL'>('ALL')

  const [severity, setSeverity] =
    useState<IncidentSeverity | 'ALL'>('ALL')

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const data = await getMyIncidents()

        if (active) {
          setIncidents(
            [...data].sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            ),
          )
        }
      } catch {
        if (active) {
          setError('Unable to retrieve your incidents.')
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
  }, [refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  function clearFilters() {
    setSearch('')
    setStatus('ALL')
    setSeverity('ALL')
  }

  const query = search.trim().toLowerCase()

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch =
      incident.title.toLowerCase().includes(query) ||
      incident.description.toLowerCase().includes(query) ||
      incident.locationText.toLowerCase().includes(query) ||
      String(incident.id).includes(query)

    const matchesStatus =
      status === 'ALL' || incident.status === status

    const matchesSeverity =
      severity === 'ALL' || incident.severity === severity

    return matchesSearch && matchesStatus && matchesSeverity
  })

  const selectedIncident = incidents.find(
    (incident) => incident.id === selectedId,
  )

  return (
    <DashboardLayout
      title="My Incidents"
      description="Track and review your submitted emergency reports."
      navigation={citizenNavigation}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

        <p className="text-sm text-slate-400">
          {!loading && !error
            ? `${incidents.length} incident reports`
            : 'Incident management'}
        </p>

        <div className="flex flex-wrap gap-3">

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
            Refresh
          </button>

          <Link
            to="/citizen/report"
            className="flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300"
          >
            <PlusCircle size={18} />
            Report Incident
          </Link>

        </div>
      </div>

      <section className="mb-6 rounded-2xl border border-white/10 bg-[#111a2b] p-5">

        <div className="grid gap-4 lg:grid-cols-[1fr_180px_180px_auto]">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              aria-label="Search incidents"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search incidents..."
              className={`${inputClass} w-full pl-11`}
            />
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as IncidentStatus | 'ALL')
            }
            className={inputClass}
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

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(event) =>
              setSeverity(event.target.value as IncidentSeverity | 'ALL')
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
        <div className="flex justify-center py-20">
          <LoaderCircle
            size={32}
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

            <p className="text-xs text-slate-500">
              Showing {filteredIncidents.length} of {incidents.length} incidents
            </p>

            {filteredIncidents.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#111a2b] p-12 text-center">

                <ClipboardList
                  size={40}
                  className="mx-auto mb-4 text-emerald-400"
                />

                <h3 className="font-semibold">
                  {incidents.length === 0
                    ? 'No incidents reported'
                    : 'No matching incidents'}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {incidents.length === 0
                    ? 'Your reports will appear here.'
                    : 'Try adjusting your search or filters.'}
                </p>

              </div>
            ) : (
              filteredIncidents.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  aria-pressed={selectedId === incident.id}
                  onClick={() => setSelectedId(incident.id)}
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

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[incident.status]}`}>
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

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${severityStyles[incident.severity]}`}>
                      {INCIDENT_SEVERITY_LABELS[incident.severity]}
                    </span>

                    <span className="text-xs text-slate-500">
                      {formatDate(incident.createdAt)}
                    </span>

                    <span className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                      View details
                      <ArrowRight size={15} />
                    </span>

                  </div>
                </button>
              ))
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
                      aria-label="Close incident details"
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

                    <div>
                      <p className="mb-2 text-xs text-slate-500">
                        DESCRIPTION
                      </p>
                      <p className="whitespace-pre-wrap break-words leading-6 text-slate-300">
                        {selectedIncident.description}
                      </p>
                    </div>

                    <div>
                      <p className="mb-2 text-xs text-slate-500">
                        LOCATION
                      </p>
                      <p className="break-words text-slate-300">
                        {selectedIncident.locationText}
                      </p>
                    </div>

                    {selectedIncident.latitude !== null &&
                      selectedIncident.longitude !== null && (
                        <div>
                          <p className="mb-2 text-xs text-slate-500">
                            GPS COORDINATES
                          </p>
                          <p className="text-slate-300">
                            {selectedIncident.latitude}, {selectedIncident.longitude}
                          </p>
                        </div>
                      )}

                    <div>
                      <p className="mb-2 text-xs text-slate-500">
                        REPORTED AT
                      </p>
                      <p className="text-slate-300">
                        {formatDate(selectedIncident.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="mb-2 text-xs text-slate-500">
                        LAST UPDATED
                      </p>
                      <p className="text-slate-300">
                        {formatDate(selectedIncident.updatedAt)}
                      </p>
                    </div>

                  </div>
                </section>

                <IncidentTimeline
                  key={`${selectedIncident.id}-${refreshKey}`}
                  incidentId={selectedIncident.id}
                />
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">

                <ClipboardList
                  size={35}
                  className="mx-auto mb-4 text-slate-600"
                />

                <h3 className="font-semibold">
                  Select an incident
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Select any incident to view its complete
                  details and status timeline.
                </p>

              </div>
            )}

          </aside>

        </div>
      )}

    </DashboardLayout>
  )
}
