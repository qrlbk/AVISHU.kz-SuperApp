import type { Order } from '@/shared/types'

/** Active pipeline: not terminal states */
export function isOrderActive(order: Order): boolean {
  return order.status !== 'ready' && order.status !== 'cancelled'
}

export function orderHasSlaRisk(order: Order): boolean {
  if (order.status === 'cancelled') return false
  if (order.sla_breached_at) return true
  return Boolean(
    order.sla_target_at &&
      order.status !== 'ready' &&
      new Date(order.sla_target_at).getTime() < Date.now()
  )
}
