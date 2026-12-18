import { Navigate, Outlet } from 'react-router'
import { LoaderCircle } from 'lucide-react'

import { useAuth } from '../features/auth/AuthContext'

import { ROLE_DASHBOARD_PATHS } from '../types/auth'
import type { UserRole } from '../types/auth'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
}

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#070d18] text-emerald-400">
        <LoaderCircle
          size={36}
          className="animate-spin"
        />
        <p className="text-sm text-slate-400">
          Verifying your session...
        </p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to={ROLE_DASHBOARD_PATHS[user.role]}
        replace
      />
    )
  }

  return <Outlet />
}
