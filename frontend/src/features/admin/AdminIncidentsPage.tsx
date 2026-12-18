import { useEffect, useState } from 'react'

import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LoaderCircle,
  MapPin,
  RefreshCw,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { adminNavigation } from './adminNavigation'

import {
  getCoordinatorIncidents,
} from '../../services/coordinatorService'

import {
  INCIDENT_STATUS_LABELS,
  INCIDENT_SEVERITY_LABELS,
} from '../../types/incident'

import type {
  IncidentStatus,
  IncidentPageResponse,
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

const panelClass =
  'rounded-2xl border border-white/10 bg-[#111a2b] p-6'

const buttonClass =
  'flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50'

export default function AdminIncidentsPage() {
  const [data, setData] =
    useState<IncidentPageResponse | null>(null)

  const [status, setStatus] =
    useState<IncidentStatus | 'ALL'>('ALL')

  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  useEffect(() => {
    let active = true

    async function loadIncidents() {
      try {
        const result = await getCoordinatorIncidents({
          page,
          size: 10,
          status: status === 'ALL' ? undefined : status,
        })

        if (active) {
          setData(result)
          setError('')
        }
      } catch {
        if (active) {
          setError('Unable to retrieve platform incidents.')
        }
      } finally {
        if (active) setLoading(false)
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
    setRefreshKey((previous) => previous + 1)
  }

  function changePage(nextPage: number) {
    setSelectedId(null)
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  function changeStatus(nextStatus: IncidentStatus | 'ALL') {
    if (nextStatus === status) return

    setStatus(nextStatus)
    setPage(0)
    setSelectedId(null)
    setLoading(true)
    setError('')
  }

  const selectedIncident = data?.content.find(
    (incident) => incident.id === selectedId,
  )

  return (
    <DashboardLayout
      title="Incident Overview"
      description="Monitor emergency incidents across the RescueGrid platform."
      navigation={adminNavigation}
    >
      <section className={`${panelClass} mb-6 flex flex-wrap items-center justify-between gap-4`}>

        <div>
          <h2 className="flex items-center gap-3 text-lg font-semibold">
            <ClipboardList size={23} className="text-emerald-400" />
            Platform Incidents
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
            onChange={(event) =>
              changeStatus(
                event.target.value as IncidentStatus | 'ALL',
              )
            }
            className="rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm outline-none"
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

          <button
            type="button"
            disabled={loading}
            onClick={refresh}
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
        <>
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">

            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px] text-left text-sm">

                <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Incident</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Severity</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Reported</th>
                    <th className="px-6 py-4">Details</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">

                  {data?.content.map((incident) => (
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
                          {incident.locationText}
                        </div>
                      </td>

                      <td className="px-6 py-5 text-slate-300">
                        {INCIDENT_SEVERITY_LABELS[incident.severity]}
                      </td>

                      <td className="px-6 py-5">
                        <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${statusStyles[incident.status]}`}>
                          {INCIDENT_STATUS_LABELS[incident.status]}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-slate-400">
                        {new Date(incident.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(incident.id)}
                          className="font-semibold text-emerald-400 hover:text-emerald-300"
                        >
                          View
                        </button>
                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>

            </div>

            {data?.content.length === 0 && (
              <div className="py-16 text-center text-sm text-slate-400">
                No matching incidents found.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5">

              <button
                type="button"
                disabled={page === 0}
                onClick={() => changePage(page - 1)}
                className={buttonClass}
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <p className="text-xs text-slate-400">
                Page {page + 1} of {Math.max(1, data?.totalPages ?? 1)}
              </p>

              <button
                type="button"
                disabled={page + 1 >= (data?.totalPages ?? 0)}
                onClick={() => changePage(page + 1)}
                className={buttonClass}
              >
                Next
                <ChevronRight size={17} />
              </button>

            </div>
          </section>

          {selectedIncident && (
            <section className={`${panelClass} mt-8`}>

              <div className="flex items-center justify-between gap-4">

                <h2 className="text-xl font-bold">
                  Incident #{selectedIncident.id}
                </h2>

                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="text-sm text-slate-400 hover:text-white"
                >
                  Close details
                </button>

              </div>

              <h3 className="mt-5 text-lg font-semibold">
                {selectedIncident.title}
              </h3>

              <dl className="mt-6 grid gap-6 md:grid-cols-2">

                {[
                  ['Description', selectedIncident.description],
                  ['Location', selectedIncident.locationText],
                  ['Status', INCIDENT_STATUS_LABELS[selectedIncident.status]],
                  ['Severity', INCIDENT_SEVERITY_LABELS[selectedIncident.severity]],
                  ['Reported by', `User #${selectedIncident.reportedById}`],
                  ['Reported at', new Date(selectedIncident.createdAt).toLocaleString()],
                  ['Last updated', new Date(selectedIncident.updatedAt).toLocaleString()],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs uppercase text-slate-500">
                      {label}
                    </dt>

                    <dd className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
                      {value}
                    </dd>
                  </div>
                ))}

              </dl>

            </section>
          )}
        </>
      )}

    </DashboardLayout>
  )
}
