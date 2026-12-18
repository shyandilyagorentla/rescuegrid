import type { ReactNode } from 'react'

import {
  Activity,
  LogOut,
  ChevronDown,
  Menu,
  X,
  UserRound,
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'

import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'

import { useAuth } from '../features/auth/AuthContext'
import { ROLE_DASHBOARD_PATHS } from '../types/auth'
import type { UserRole } from '../types/auth'

export interface DashboardNavigationItem {
  label: string
  path: string
  icon: LucideIcon
  end?: boolean
  disabled?: boolean
}

interface DashboardLayoutProps {
  children: ReactNode
  title: string
  description?: string
  navigation: DashboardNavigationItem[]
}

const ROLE_NAMES: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  COORDINATOR: 'Coordinator',
  RESPONDER: 'Responder',
  CITIZEN: 'Citizen',
}

export default function DashboardLayout({
  children,
  title,
  description,
  navigation,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  if (!user) {
    return null
  }

  const roleName = ROLE_NAMES[user.role]
  const dashboardPath = ROLE_DASHBOARD_PATHS[user.role]

  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#070d18] text-white">

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0c1422] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen
            ? 'visible translate-x-0'
            : 'invisible -translate-x-full lg:visible'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">

          <Link
            to={dashboardPath}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
              <Activity size={23} strokeWidth={2.6} />
            </div>

            <div>
              <p className="text-lg font-bold tracking-tight">
                RescueGrid
              </p>

              <p className="text-[10px] uppercase tracking-widest text-slate-500">
                {roleName} workspace
              </p>
            </div>
          </Link>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 lg:hidden"
          >
            <X size={22} />
          </button>

        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">

          <p className="mb-4 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Workspace
          </p>

          <nav
            aria-label="Dashboard navigation"
            className="space-y-1.5"
          >
            {navigation.map((item) => {
              const Icon = item.icon

              if (item.disabled) {
                return (
                  <div
                    key={item.path}
                    aria-disabled="true"
                    className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600"
                  >
                    <Icon size={19} />

                    <span className="flex-1">
                      {item.label}
                    </span>

                    <span className="text-[9px] uppercase">
                      Soon
                    </span>
                  </div>
                )
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-emerald-400/10 text-emerald-400'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

        </div>

        <div className="border-t border-white/10 p-4">

          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-sm font-bold text-emerald-400">
              {initials || <UserRound size={18} />}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.fullName}
              </p>

              <p className="truncate text-xs text-slate-500">
                {roleName}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-400"
          >
            <LogOut size={18} />
            Sign out
          </button>

        </div>
      </aside>

      <div className="min-h-screen lg:ml-64">

        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#070d18]/95 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex items-center gap-4">

            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden"
            >
              <Menu size={24} />
            </button>

            <div>
              <p className="text-sm font-semibold">
                {roleName} Workspace
              </p>

              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Signed in
              </div>
            </div>

          </div>

          <div className="relative">

            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2 transition hover:bg-white/10"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-400/10 text-sm font-bold text-emerald-400">
                {initials || <UserRound size={17} />}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-32 truncate text-sm font-medium">
                  {user.fullName}
                </p>

                <p className="text-xs text-slate-500">
                  {roleName}
                </p>
              </div>

              <ChevronDown
                size={15}
                className="text-slate-500"
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-3 w-64 rounded-xl border border-white/10 bg-[#111a2b] p-3 shadow-xl">

                <div className="border-b border-white/10 px-3 pb-3">
                  <p className="truncate text-sm font-semibold">
                    {user.fullName}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    {user.email}
                  </p>
                </div>

                <Link
                  to="/"
                  onClick={() => setProfileOpen(false)}
                  className="mt-2 block rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5"
                >
                  Back to homepage
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-400 hover:bg-rose-400/10"
                >
                  <LogOut size={16} />
                  Sign out
                </button>

              </div>
            )}

          </div>

        </header>

        <main className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8">

          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight">
              {title}
            </h1>

            {description && (
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {description}
              </p>
            )}
          </div>

          {children}

        </main>

      </div>
    </div>
  )
}
