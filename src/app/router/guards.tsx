import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { FullPageSpinner } from '@/shared/ui'
import type { UserRole } from '@/shared/types'
import { homePathForRole } from './rolePaths'

export function AuthGuard() {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) return <FullPageSpinner />
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />

  return <Outlet />
}

export function RoleGuard({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, isLoading } = useAuthStore()

  if (isLoading) return <FullPageSpinner />
  if (!user) return <Navigate to="/auth/login" replace />
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  return <Outlet />
}

export function GuestGuard() {
  const { isAuthenticated, user, isLoading } = useAuthStore()

  if (isLoading) return <FullPageSpinner />
  if (isAuthenticated && user) {
    return <Navigate to={homePathForRole(user.role)} replace />
  }

  return <Outlet />
}

export function RoleRedirect() {
  const { user, isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) return <FullPageSpinner />
  if (!isAuthenticated || !user) return <Navigate to="/auth/login" replace />

  return <Navigate to={homePathForRole(user.role)} replace />
}
