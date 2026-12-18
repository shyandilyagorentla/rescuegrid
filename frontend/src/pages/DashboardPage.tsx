import {
  Activity,
  ShieldCheck,
  LogOut,
  UserRound,
  LayoutDashboard,
} from 'lucide-react'

import { Link, useNavigate } from 'react-router'

import { useAuth } from '../features/auth/AuthContext'
import type { UserRole } from '../types/auth'

const roleNames: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  COORDINATOR: 'Coordinator',
  RESPONDER: 'Responder',
  CITIZEN: 'Citizen',
}

const roleDescriptions: Record<UserRole, string> = {
  ADMIN:
    'Manage platform users and administrative operations.',
  COORDINATOR:
    'Review incidents and coordinate emergency response teams.',
  RESPONDER:
    'Manage assigned missions and update response progress.',
  CITIZEN:
    'Report emergencies and track your incident progress.',
}

export default function DashboardPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#070d18] text-white">
      <div className="mx-auto max-w-7xl px-6">

        <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-white/10 py-4">

          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950">
              <Activity size={25} strokeWidth={2.6} />
            </div>

            <div>
              <div className="text-xl font-bold">
                RescueGrid
              </div>
              <div className="text-xs uppercase tracking-widest text-slate-400">
                {roleNames[user.role]} Workspace
              </div>
            </div>
          </Link>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:border-rose-400/30 hover:text-rose-400"
          >
            <LogOut size={17} />
            Sign out
          </button>

        </header>

        <main className="py-12">

          <div className="mb-8 flex items-center gap-2 text-sm text-emerald-400">
            <LayoutDashboard size={17} />
            Dashboard
          </div>

          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Welcome, {user.fullName}
          </h1>

          <p className="mt-3 text-slate-400">
            {roleDescriptions[user.role]}
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-2">

            <section className="rounded-2xl border border-white/10 bg-[#111a2b] p-7">

              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                <UserRound size={24} />
              </div>

              <h2 className="text-xl font-semibold">
                Account information
              </h2>

              <dl className="mt-6 space-y-4 text-sm">
                {[
                  ['User ID', String(user.id)],
                  ['Full name', user.fullName],
                  ['Email', user.email],
                  ['Role', roleNames[user.role]],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap justify-between gap-2 border-b border-white/5 pb-3"
                  >
                    <dt className="text-slate-400">
                      {label}
                    </dt>
                    <dd className="font-medium break-all">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

            </section>

            <section className="rounded-2xl border border-white/10 bg-[#111a2b] p-7">

              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400">
                <ShieldCheck size={24} />
              </div>

              <h2 className="text-xl font-semibold">
                Session status
              </h2>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-4 py-2 text-sm text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Signed in
              </div>

              <p className="mt-5 text-sm leading-7 text-slate-400">
                You are signed in to your designated
                RescueGrid workspace.
              </p>

            </section>

          </div>

          <div className="mt-8 rounded-2xl border border-dashed border-white/10 p-8 text-center">

            <h2 className="font-semibold">
              Workspace development
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Role-specific operational modules will
              be integrated in the upcoming development stages.
            </p>

          </div>

        </main>

      </div>
    </div>
  )
}
