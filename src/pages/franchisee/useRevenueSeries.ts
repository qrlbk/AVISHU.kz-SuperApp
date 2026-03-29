import { useMemo } from 'react'
import type { Order } from '@/shared/types'

function startOfDay(d: Date): number {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}

/** Last 7 calendar days revenue from order created_at (demo-quality aggregation). */
export function useRevenueSeries(orders: Order[]) {
  return useMemo(() => {
    const days = 7
    const today = startOfDay(new Date())
    const labels: string[] = []
    const values: number[] = []
    for (let i = days - 1; i >= 0; i--) {
      const t = today - i * 86400000
      labels.push(
        new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })
      )
      const dayStart = t
      const dayEnd = t + 86400000
      const sum = orders.reduce((acc, o) => {
        const ts = new Date(o.created_at).getTime()
        if (ts >= dayStart && ts < dayEnd) return acc + Number(o.total_amount)
        return acc
      }, 0)
      values.push(sum)
    }
    return { labels, values }
  }, [orders])
}
