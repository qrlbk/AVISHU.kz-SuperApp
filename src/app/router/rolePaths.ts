import type { UserRole } from '@/shared/types'

export function homePathForRole(role: UserRole): string {
  switch (role) {
    case 'client':
      return '/client'
    case 'franchisee':
      return '/franchisee'
    case 'production':
      return '/production'
    case 'owner':
      return '/owner'
    case 'manager':
      return '/manager'
    case 'warehouse':
      return '/warehouse'
    default:
      return '/auth/login'
  }
}
