import type { OrderStatus, UserRole } from '@/shared/types'

const TRANSITIONS: Record<OrderStatus, { next: OrderStatus; allowedRoles: UserRole[] }[]> = {
  created: [{ next: 'accepted', allowedRoles: ['franchisee', 'manager'] }],
  accepted: [{ next: 'queued_for_production', allowedRoles: ['franchisee', 'manager'] }],
  queued_for_production: [{ next: 'in_production', allowedRoles: ['production'] }],
  in_production: [{ next: 'ready', allowedRoles: ['production'] }],
  ready: [],
  cancelled: [],
}

const CANCEL_FROM: Partial<Record<OrderStatus, UserRole[]>> = {
  created: ['franchisee', 'manager'],
  accepted: ['franchisee', 'manager'],
  queued_for_production: ['franchisee', 'manager'],
  in_production: ['franchisee', 'manager'],
}

export function canCancelOrder(status: OrderStatus, role: UserRole): boolean {
  if (status === 'ready' || status === 'cancelled') return false
  const roles = CANCEL_FROM[status]
  return Boolean(roles?.includes(role))
}

export function canTransition(
  current: OrderStatus,
  target: OrderStatus,
  role: UserRole
): boolean {
  if (target === 'cancelled') {
    return canCancelOrder(current, role)
  }
  const allowed = TRANSITIONS[current]
  return allowed.some((t) => t.next === target && t.allowedRoles.includes(role))
}

export function getNextStatus(current: OrderStatus, role: UserRole): OrderStatus | null {
  if (current === 'cancelled' || current === 'ready') return null
  const allowed = TRANSITIONS[current]
  const transition = allowed.find((t) => t.allowedRoles.includes(role))
  return transition?.next ?? null
}

/** i18n key under `translation`, or null if no action for this role/state */
export function getActionLabelKey(current: OrderStatus, role: UserRole): string | null {
  const next = getNextStatus(current, role)
  if (!next) return null

  const keys: Record<string, string> = {
    'franchisee:created->accepted': 'order.action.franchisee.accept',
    'franchisee:accepted->queued_for_production': 'order.action.franchisee.send_production',
    'manager:created->accepted': 'order.action.franchisee.accept',
    'manager:accepted->queued_for_production': 'order.action.franchisee.send_production',
    'production:queued_for_production->in_production': 'order.action.production.start',
    'production:in_production->ready': 'order.action.production.complete',
  }

  return keys[`${role}:${current}->${next}`] ?? null
}

export const STATUS_ORDER: OrderStatus[] = [
  'created',
  'accepted',
  'queued_for_production',
  'in_production',
  'ready',
  'cancelled',
]
