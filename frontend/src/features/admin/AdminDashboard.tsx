import DashboardQuickActions from '../../components/dashboard/DashboardQuickActions'
import { useEffect, useState } from 'react'

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Truck,
  UserRound,
  UsersRound,
  RadioTower,
} from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { adminNavigation } from './adminNavigation'

import { useAuth } from '../auth/AuthContext'
import { getAllAdminUsers } from '../../services/adminService'
import { getCoordinatorIncidents } from '../../services/coordinatorService'

import type {
  AuthUser,
  UserRole,
} from '../../types/auth'

interface IncidentStatistics {
  total: number
  pending: number
  active: number
  closed: number
}

const roleStyles: Record<UserRole, string> = {
  ADMIN: 'bg-rose-400/10 text-rose-400',
  COORDINATOR: 'bg-violet-400/10 text-violet-400',
  RESPONDER: 'bg-amber-400/10 text-amber-400',
  CITIZEN: 'bg-emerald-400/10 text-emerald-400',
}

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  COORDINATOR: 'Coordinator',
  RESPONDER: 'Responder',
  CITIZEN: 'Citizen',
}

export default function AdminDashboard() {
  const { user } = useAuth()

  const [users, setUsers] = useState<AuthUser[]>([])

  const [incidentStats, setIncidentStats] =
    useState<IncidentStatistics | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const [
          userRecords,
          total,
          pending,
          assigned,
          inProgress,
          closed,
        ] = await Promise.all([
          getAllAdminUsers(),
          getCoordinatorIncidents({ size: 1 }),
          getCoordinatorIncidents({
            status: 'REPORTED',
            size: 1,
          }),
          getCoordinatorIncidents({
            status: 'ASSIGNED',
            size: 1,
          }),
          getCoordinatorIncidents({
            status: 'IN_PROGRESS',
            size: 1,
          }),
          getCoordinatorIncidents({
            status: 'CLOSED',
            size: 1,
          }),
        ])

        if (!active) return

        setUsers(userRecords)

        setIncidentStats({
          total: total.totalElements,
          pending: pending.totalElements,
          active:
            assigned.totalElements +
            inProgress.totalElements,
          closed: closed.totalElements,
        })

        setError('')
      } catch {
        if (active) {
          setError(
            'Unable to retrieve platform statistics.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadDashboard()

    return () => {
      active = false
    }
  }, [refreshKey, user?.id])

  function refresh() {
    setLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  function countRole(role: UserRole) {
    return users.filter(
      (record) => record.role === role,
    ).length
  }

  const userCards = [
    {
      label: 'Total Users',
      value: users.length,
      icon: UsersRound,
      color: 'bg-blue-400/10 text-blue-400',
    },
    {
      label: 'Administrators',
      value: countRole('ADMIN'),
      icon: ShieldCheck,
      color: 'bg-rose-400/10 text-rose-400',
    },
    {
      label: 'Coordinators',
      value: countRole('COORDINATOR'),
      icon: RadioTower,
      color: 'bg-violet-400/10 text-violet-400',
    },
    {
      label: 'Responders',
      value: countRole('RESPONDER'),
      icon: Truck,
      color: 'bg-amber-400/10 text-amber-400',
    },
    {
      label: 'Citizens',
      value: countRole('CITIZEN'),
      icon: UserRound,
      color: 'bg-emerald-400/10 text-emerald-400',
    },
  ]

  const incidentCards = [
    {
      label: 'Total Incidents',
      value: incidentStats?.total,
      icon: ClipboardList,
      color: 'bg-blue-400/10 text-blue-400',
    },
    {
      label: 'Pending Reviews',
      value: incidentStats?.pending,
      icon: ShieldCheck,
      color: 'bg-amber-400/10 text-amber-400',
    },
    {
      label: 'Active Missions',
      value: incidentStats?.active,
      icon: Activity,
      color: 'bg-violet-400/10 text-violet-400',
    },
    {
      label: 'Closed Incidents',
      value: incidentStats?.closed,
      icon: CheckCircle2,
      color: 'bg-emerald-400/10 text-emerald-400',
    },
  ]

  const recentUsers = [...users]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5)

  return (
    <DashboardLayout
      title="Administrator Dashboard"
      description="Monitor platform users and emergency response operations."
      navigation={adminNavigation}
    >

      <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-emerald-400/15 bg-gradient-to-r from-emerald-400/10 to-[#111a2b] p-7">

        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <ShieldCheck size={17} />
            Administration Center
          </p>

          <h2 className="text-2xl font-bold">
            Welcome, {user?.fullName}
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Manage platform access and oversee
            RescueGrid emergency response operations.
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
    "label": "Manage Users",
    "description": "Manage account roles and access.",
    "path": "/admin/users"
  },
  {
    "label": "Incident Overview",
    "description": "Monitor platform-wide incidents.",
    "path": "/admin/incidents"
  },
  {
    "label": "System Health",
    "description": "Check backend service availability.",
    "path": "/admin/system"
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

      <h2 className="mb-4 text-xl font-semibold">
        Platform Users
      </h2>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">

        {userCards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111a2b] p-6"
            >

              <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}>
                <Icon size={24} />
              </div>

              <p className="text-sm text-slate-400">
                {card.label}
              </p>

              <p className="mt-2 text-4xl font-bold">
                {loading || error ? '—' : card.value}
              </p>

            </article>
          )
        })}

      </section>

      <p className="mt-3 text-xs text-slate-500">
        User totals include enabled and disabled accounts.
      </p>

      <h2 className="mb-4 mt-9 text-xl font-semibold">
        Emergency Operations
      </h2>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {incidentCards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111a2b] p-6"
            >

              <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}>
                <Icon size={24} />
              </div>

              <p className="text-sm text-slate-400">
                {card.label}
              </p>

              <p className="mt-2 text-4xl font-bold">
                {loading || error ? '—' : card.value ?? '—'}
              </p>

            </article>
          )
        })}

      </section>

      <section className="mt-8 rounded-2xl border border-white/10 bg-[#111a2b] p-6">

        <h2 className="text-xl font-semibold">
          User Role Distribution
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Distribution of registered platform accounts.
        </p>

        <div className="mt-6 space-y-5">

          {userCards.slice(1).map((card) => {
            const percentage =
              users.length > 0
                ? card.value / users.length * 100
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
              Recent User Accounts
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Five registered accounts with the highest user IDs.
            </p>
          </div>

          <UsersRound
            size={24}
            className="text-emerald-400"
          />

        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <LoaderCircle
              size={32}
              className="animate-spin text-emerald-400"
            />
          </div>
        ) : error ? (
          <div className="py-16 text-center text-sm text-slate-400">
            User information is currently unavailable.
          </div>
        ) : recentUsers.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            No registered users found.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[650px] text-left text-sm">

              <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">User ID</th>
                  <th className="px-6 py-4">Full Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">

                {recentUsers.map((record) => (
                  <tr
                    key={record.id}
                    className="hover:bg-white/[0.025]"
                  >

                    <td className="px-6 py-5 text-slate-400">
                      #{record.id}
                    </td>

                    <td className="px-6 py-5 font-semibold">
                      {record.fullName}
                    </td>

                    <td className="px-6 py-5 text-slate-400">
                      {record.email}
                    </td>

                    <td className="px-6 py-5">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${roleStyles[record.role]}`}>
                        {roleLabels[record.role]}
                      </span>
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
