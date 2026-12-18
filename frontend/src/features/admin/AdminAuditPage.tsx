import { useEffect, useState } from 'react'

import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  History,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { adminNavigation } from './adminNavigation'

import {
  getAdminAuditHistory,
} from '../../services/adminAuditService'

import type {
  AdminAuditPageResponse,
} from '../../services/adminAuditService'

const buttonClass =
  'flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50'

function AccountStatus({ enabled }: { enabled: boolean }) {
  return (
    <span className={enabled
      ? 'text-emerald-400'
      : 'text-rose-400'
    }>
      {enabled ? 'Enabled' : 'Disabled'}
    </span>
  )
}

export default function AdminAuditPage() {
  const [data, setData] =
    useState<AdminAuditPageResponse | null>(null)

  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [userId, setUserId] =
    useState<number | undefined>()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadHistory() {
      try {
        const result = await getAdminAuditHistory(
          page,
          20,
          userId,
        )

        if (active) {
          setData(result)
          setError('')
        }
      } catch {
        if (active) {
          setError('Unable to retrieve audit history.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadHistory()

    return () => {
      active = false
    }
  }, [page, userId, refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  function applyFilter() {
    const value = search.trim()
    const parsed = Number(value)

    if (
      value &&
      (
        !/^\d+$/.test(value) ||
        !Number.isSafeInteger(parsed) ||
        parsed <= 0
      )
    ) {
      setFilterError('Enter a valid positive user ID.')
      return
    }

    setFilterError('')
    setUserId(value ? parsed : undefined)
    setPage(0)
    refresh()
  }

  function changePage(next: number) {
    setLoading(true)
    setError('')
    setPage(next)
  }

  return (
    <DashboardLayout
      title="Audit History"
      description="Review administrative account and permission changes."
      navigation={adminNavigation}
    >

      <section className="mb-8 rounded-2xl border border-emerald-400/15 bg-[#111a2b] p-7">

        <div className="flex items-start gap-4">

          <div className="rounded-xl bg-emerald-400/10 p-3">
            <ShieldCheck
              size={28}
              className="text-emerald-400"
            />
          </div>

          <div>
            <h2 className="text-xl font-semibold">
              Administrative Accountability
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Review recorded changes to account roles
              and access permissions. Audit history is
              read-only through this interface.
            </p>
          </div>

        </div>

        <p className="mt-6 text-4xl font-bold">
          {loading || error
            ? '—'
            : data?.totalElements ?? 0}
        </p>

        <p className="mt-2 text-sm text-slate-400">
          {userId
            ? `Audit events for user #${userId}`
            : 'Total recorded audit events'}
        </p>

      </section>

      <section className="mb-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <h2 className="flex items-center gap-3 font-semibold">
            <History size={22} className="text-emerald-400" />
            Access Change History
          </h2>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className={buttonClass}
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>

        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            applyFilter()
          }}
          className="flex flex-wrap gap-3"
        >

          <input
            aria-label="Filter by user ID"
            inputMode="numeric"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Filter by user ID..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm outline-none focus:border-emerald-400"
          />

          <button
            type="submit"
            className={buttonClass}
          >
            <Search size={17} />
            Search
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch('')
              setUserId(undefined)
              setPage(0)
              setFilterError('')
              refresh()
            }}
            className={buttonClass}
          >
            Clear
          </button>

        </form>

        {filterError && (
          <p role="alert" className="mt-3 text-sm text-rose-400">
            {filterError}
          </p>
        )}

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
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1000px] text-left text-sm">

              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Event ID</th>
                  <th className="px-6 py-4">Administrator</th>
                  <th className="px-6 py-4">Affected User</th>
                  <th className="px-6 py-4">Role Change</th>
                  <th className="px-6 py-4">Account Status</th>
                  <th className="px-6 py-4">Timestamp</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {data?.content.map((event) => (
                  <tr
                    key={event.id}
                    className="hover:bg-white/[0.025]"
                  >

                    <td className="px-6 py-5 text-slate-400">
                      #{event.id}
                    </td>

                    <td className="px-6 py-5 font-medium">
                      User #{event.administratorId}
                    </td>

                    <td className="px-6 py-5">
                      User #{event.userId}
                    </td>

                    <td className="px-6 py-5">

                      {event.previousRole === event.newRole ? (
                        <span className="text-slate-400">
                          {event.newRole} — Unchanged
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 whitespace-nowrap text-xs">
                          <span className="text-slate-400">
                            {event.previousRole}
                          </span>

                          <ArrowRight size={15} />

                          <span className="font-semibold text-emerald-400">
                            {event.newRole}
                          </span>
                        </div>
                      )}

                    </td>

                    <td className="px-6 py-5">

                      <div className="flex items-center gap-2 whitespace-nowrap text-xs">

                        <AccountStatus
                          enabled={event.previousEnabled}
                        />

                        {event.previousEnabled !== event.newEnabled ? (
                          <>
                            <ArrowRight size={15} />

                            <AccountStatus
                              enabled={event.newEnabled}
                            />
                          </>
                        ) : (
                          <span className="text-slate-500">
                            — Unchanged
                          </span>
                        )}

                      </div>

                    </td>

                    <td className="whitespace-nowrap px-6 py-5 text-slate-400">
                      {new Date(event.createdAt).toLocaleString()}
                    </td>

                  </tr>
                ))}

              </tbody>
            </table>

          </div>

          {data?.content.length === 0 && (
            <div className="py-16 text-center">

              <History
                size={40}
                className="mx-auto mb-4 text-slate-500"
              />

              <h3 className="font-semibold">
                No audit records found
              </h3>

              <p className="mt-3 text-sm text-slate-400">
                Successful account access changes
                will appear here.
              </p>

            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-5">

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
      )}

    </DashboardLayout>
  )
}
