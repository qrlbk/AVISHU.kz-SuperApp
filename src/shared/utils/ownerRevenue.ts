import type { Order } from '@/shared/types'

function startOfLocalDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Week starts Monday (local). */
export function startOfLocalWeekMonday(reference: Date): Date {
  const d = startOfLocalDay(reference)
  const day = d.getDay()
  const offset = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + offset)
  return d
}

export interface OwnerRevenueBuckets {
  today: number
  week: number
  month: number
  year: number
}

/**
 * Sum of total_amount for completed (ready) orders, attributed by updated_at (completion proxy).
 */
export function computeOwnerRevenueBuckets(orders: Order[], now: Date = new Date()): OwnerRevenueBuckets {
  const nowMs = now.getTime()
  const todayStart = startOfLocalDay(now).getTime()
  const weekStart = startOfLocalWeekMonday(now).getTime()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime()
  const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).getTime()

  let today = 0
  let week = 0
  let month = 0
  let year = 0

  for (const o of orders) {
    if (o.status !== 'ready') continue
    const t = new Date(o.updated_at).getTime()
    if (Number.isNaN(t)) continue
    const amt = Number(o.total_amount)
    if (!Number.isFinite(amt)) continue

    if (t >= todayStart && t <= nowMs) today += amt
    if (t >= weekStart && t <= nowMs) week += amt
    if (t >= monthStart && t <= nowMs) month += amt
    if (t >= yearStart && t <= nowMs) year += amt
  }

  return { today, week, month, year }
}
