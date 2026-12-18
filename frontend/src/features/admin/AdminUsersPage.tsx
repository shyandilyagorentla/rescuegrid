import { useEffect, useState } from 'react'

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react'

import axios from 'axios'

import DashboardLayout from '../../layouts/DashboardLayout'
import { adminNavigation } from './adminNavigation'

import {
  getAllManagedUsers,
  updateUserAccess,
} from '../../services/adminService'

import type {
  AdminManagedUser,
} from '../../services/adminService'

import type { UserRole } from '../../types/auth'

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  COORDINATOR: 'Coordinator',
  RESPONDER: 'Responder',
  CITIZEN: 'Citizen',
}

const roleStyles: Record<UserRole, string> = {
  ADMIN: 'bg-rose-400/10 text-rose-400',
  COORDINATOR: 'bg-violet-400/10 text-violet-400',
  RESPONDER: 'bg-amber-400/10 text-amber-400',
  CITIZEN: 'bg-emerald-400/10 text-emerald-400',
}

const editableRoles: UserRole[] = [
  'CITIZEN',
  'COORDINATOR',
  'RESPONDER',
]

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#070d18] px-4 py-3 text-sm text-slate-300 outline-none focus:border-emerald-400'

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminManagedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] =
    useState<UserRole | 'ALL'>('ALL')

  const [statusFilter, setStatusFilter] =
    useState<'ALL' | 'ENABLED' | 'DISABLED'>('ALL')

  const [page, setPage] = useState(0)

  const [selectedId, setSelectedId] =
    useState<number | null>(null)

  const [draftRole, setDraftRole] =
    useState<UserRole>('CITIZEN')

  const [draftEnabled, setDraftEnabled] = useState(true)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')

  const pageSize = 10

  useEffect(() => {
    let active = true

    async function loadUsers() {
      try {
        const result = await getAllManagedUsers()

        if (active) {
          setUsers(
            [...result].sort((a, b) => b.id - a.id),
          )
          setError('')
        }
      } catch {
        if (active) {
          setError('Unable to retrieve platform users.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadUsers()

    return () => {
      active = false
    }
  }, [refreshKey])

  function refresh() {
    setLoading(true)
    setError('')
    setActionError('')
    setSelectedId(null)
    setRefreshKey((previous) => previous + 1)
  }

  function selectUser(user: AdminManagedUser) {
    setSelectedId(user.id)
    setDraftRole(user.role)
    setDraftEnabled(user.enabled)
    setActionError('')
    setSuccess('')
  }

  const selectedUser = users.find(
    (user) => user.id === selectedId,
  )

  const query = search.trim().toLowerCase()

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.fullName.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      String(user.id).includes(query)

    const matchesRole =
      roleFilter === 'ALL' || user.role === roleFilter

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ENABLED' && user.enabled) ||
      (statusFilter === 'DISABLED' && !user.enabled)

    return matchesSearch && matchesRole && matchesStatus
  })

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / pageSize),
  )

  const currentPage = Math.min(page, totalPages - 1)

  const visibleUsers = filteredUsers.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  )

  const hasChanges =
    selectedUser &&
    (
      selectedUser.role !== draftRole ||
      selectedUser.enabled !== draftEnabled
    )

  async function saveAccess() {
    if (
      saving ||
      !selectedUser ||
      !hasChanges ||
      selectedUser.role === 'ADMIN' ||
      draftRole === 'ADMIN'
    ) {
      return
    }

    if (!window.confirm(
      `Update access for ${selectedUser.fullName}?\n` +
      `Role: ${roleLabels[draftRole]}\n` +
      `Account: ${draftEnabled ? 'Enabled' : 'Disabled'}`,
    )) {
      return
    }

    setSaving(true)
    setActionError('')
    setSuccess('')

    try {
      const updated = await updateUserAccess(
        selectedUser.id,
        {
          role: draftRole,
          enabled: draftEnabled,
        },
      )

      setUsers((previous) =>
        previous.map((user) =>
          user.id === updated.id ? updated : user,
        ),
      )

      setSelectedId(null)
      setSuccess(
        `Access updated successfully for ${updated.fullName}.`,
      )
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 409) {
          setActionError(
            'This responder has active missions or the update conflicts with current records.',
          )
        } else if (status === 403) {
          setActionError(
            'This account is protected or access is forbidden.',
          )
        } else if (status === 401) {
          setActionError(
            'Your session has expired. Please sign in again.',
          )
        } else if (status === 404) {
          setActionError('User no longer exists. Refresh the directory.')
        } else {
          setActionError(
            'Update could not be confirmed. Refresh before retrying.',
          )
        }
      } else {
        setActionError('An unexpected error occurred.')
      }
    } finally {
      setSaving(false)
    }
  }

  const enabledCount = users.filter(
    (user) => user.enabled,
  ).length

  const cards = [
    {
      label: 'Total Users',
      value: users.length,
      icon: UsersRound,
      color: 'text-blue-400',
    },
    {
      label: 'Enabled Accounts',
      value: enabledCount,
      icon: CheckCircle2,
      color: 'text-emerald-400',
    },
    {
      label: 'Disabled Accounts',
      value: users.length - enabledCount,
      icon: LockKeyhole,
      color: 'text-rose-400',
    },
    {
      label: 'Administrators',
      value: users.filter((user) => user.role === 'ADMIN').length,
      icon: ShieldCheck,
      color: 'text-violet-400',
    },
  ]

  return (
    <DashboardLayout
      title="User Management"
      description="Manage platform roles, account access and registered users."
      navigation={adminNavigation}
    >
      <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <article
            key={label}
            className="rounded-2xl border border-white/10 bg-[#111a2b] p-6"
          >
            <Icon size={25} className={color} />

            <p className="mt-5 text-sm text-slate-400">
              {label}
            </p>

            <p className="mt-2 text-4xl font-bold">
              {loading || error ? '—' : value}
            </p>
          </article>
        ))}
      </section>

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
          className="mb-6 flex items-center gap-3 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-400"
        >
          <AlertCircle size={20} />
          {actionError}
        </div>
      )}

      <section className="mb-6 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-lg font-semibold">
              User Directory
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {loading || error
                ? 'Registered platform accounts'
                : `${filteredUsers.length} matching accounts`}
            </p>
          </div>

          <button
            type="button"
            disabled={loading || saving}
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

        <div className="grid gap-4 lg:grid-cols-[1fr_190px_190px_auto]">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              aria-label="Search users"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
              placeholder="Search name, email or ID..."
              className={`${inputClass} pl-11`}
            />
          </div>

          <select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(
                event.target.value as UserRole | 'ALL',
              )
              setPage(0)
            }}
            className={inputClass}
          >
            <option value="ALL">All roles</option>

            {Object.entries(roleLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter account status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(
                event.target.value as
                  'ALL' | 'ENABLED' | 'DISABLED',
              )
              setPage(0)
            }}
            className={inputClass}
          >
            <option value="ALL">All statuses</option>
            <option value="ENABLED">Enabled</option>
            <option value="DISABLED">Disabled</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch('')
              setRoleFilter('ALL')
              setStatusFilter('ALL')
              setPage(0)
            }}
            className={buttonClass}
          >
            Clear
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
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111a2b]">

          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left text-sm">

              <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">User</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {visibleUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-white/[0.025]"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-slate-400">
                          <UserRound size={19} />
                        </div>

                        <div>
                          <p className="font-semibold">
                            {user.fullName}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            User #{user.id}
                          </p>
                        </div>

                      </div>
                    </td>

                    <td className="px-6 py-5 text-slate-400">
                      {user.email}
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-xs font-medium ${roleStyles[user.role]}`}>
                        {roleLabels[user.role]}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-xs ${
                        user.enabled
                          ? 'bg-emerald-400/10 text-emerald-400'
                          : 'bg-rose-400/10 text-rose-400'
                      }`}>
                        {user.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>

                    <td className="px-6 py-5">

                      {user.role === 'ADMIN' ? (
                        <span className="flex items-center gap-2 text-xs text-slate-500">
                          <LockKeyhole size={15} />
                          Protected
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => selectUser(user)}
                          className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                        >
                          Manage Access
                        </button>
                      )}

                    </td>
                  </tr>
                ))}

              </tbody>
            </table>

          </div>

          {visibleUsers.length === 0 && (
            <div className="py-16 text-center text-sm text-slate-400">
              No matching users found.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-5">

            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
              className={buttonClass}
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <p className="text-xs text-slate-400">
              Page {currentPage + 1} of {totalPages}
            </p>

            <button
              type="button"
              disabled={currentPage + 1 >= totalPages}
              onClick={() => setPage(currentPage + 1)}
              className={buttonClass}
            >
              Next
              <ChevronRight size={17} />
            </button>

          </div>
        </section>
      )}

      {selectedUser && !loading && !error && (
        <section
          aria-label="Manage user access"
          className="mt-8 rounded-2xl border border-emerald-400/20 bg-[#111a2b] p-7"
        >

          <div className="flex items-center justify-between gap-4">

            <div>
              <h2 className="text-xl font-bold">
                Manage User Access
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {selectedUser.fullName} — #{selectedUser.id}
              </p>
            </div>

            <button
              type="button"
              aria-label="Close access editor"
              disabled={saving}
              onClick={() => setSelectedId(null)}
              className="text-slate-400 hover:text-white"
            >
              <X size={22} />
            </button>

          </div>

          <p className="mt-4 break-words text-sm text-slate-400">
            {selectedUser.email}
          </p>

          <div className="mt-6 grid gap-6 md:grid-cols-2">

            <div>
              <label
                htmlFor="access-role"
                className="mb-3 block text-sm text-slate-300"
              >
                Account role
              </label>

              <select
                id="access-role"
                value={draftRole}
                disabled={saving}
                onChange={(event) =>
                  setDraftRole(event.target.value as UserRole)
                }
                className={inputClass}
              >
                {editableRoles.map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="access-status"
                className="mb-3 block text-sm text-slate-300"
              >
                Account status
              </label>

              <select
                id="access-status"
                value={String(draftEnabled)}
                disabled={saving}
                onChange={(event) =>
                  setDraftEnabled(event.target.value === 'true')
                }
                className={inputClass}
              >
                <option value="true">Enabled</option>
                <option value="false">Disabled</option>
              </select>
            </div>

          </div>

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-400/5 p-4 text-sm text-slate-400">

            <ShieldCheck
              size={20}
              className="shrink-0 text-amber-400"
            />

            Access changes affect subsequent authenticated
            requests. Responders with active missions cannot
            be disabled or reassigned to another role.

          </div>

          <div className="mt-6 flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={saving}
              onClick={() => setSelectedId(null)}
              className={buttonClass}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={saving || !hasChanges}
              onClick={() => void saveAccess()}
              className="flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Save size={18} />
              )}

              {saving ? 'Saving...' : 'Save Changes'}
            </button>

          </div>

        </section>
      )}

    </DashboardLayout>
  )
}
