import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { Order, OrderStatus } from '@/shared/types'

const STATUS_ORDER: OrderStatus[] = [
  'created',
  'accepted',
  'queued_for_production',
  'in_production',
  'ready',
  'cancelled',
]

const STATUS_COLORS: Record<OrderStatus, string> = {
  created: 'var(--color-status-created)',
  accepted: 'var(--color-status-accepted)',
  queued_for_production: 'var(--color-status-queued)',
  in_production: 'var(--color-status-production)',
  ready: 'var(--color-status-ready)',
  cancelled: 'var(--color-status-cancelled)',
}

export function SalesSparkline({ values }: { values: number[] }) {
  const w = 320
  const h = 112
  const pad = 8
  const max = Math.max(...values, 1)
  const min = 0
  const innerW = w - pad * 2
  const innerH = h - pad * 2
  const pts = values.map((v, i) => {
    const x = pad + (innerW * (values.length <= 1 ? 0.5 : i / (values.length - 1)))
    const y = pad + innerH * (1 - (v - min) / (max - min))
    return `${x},${y}`
  })
  const d = pts.length ? `M ${pts.join(' L ')}` : ''

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-28 text-brand-gold"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${d} L ${pad + innerW} ${pad + innerH} L ${pad} ${pad + innerH} Z`}
        fill="url(#sparkFill)"
        className="text-brand-gold"
      />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function StatusDonut({ orders }: { orders: Order[] }) {
  const { t } = useTranslation()
  const counts = useMemo(() => {
    const c: Record<OrderStatus, number> = {
      created: 0,
      accepted: 0,
      queued_for_production: 0,
      in_production: 0,
      ready: 0,
      cancelled: 0,
    }
    for (const o of orders) {
      c[o.status] += 1
    }
    return c
  }, [orders])

  const total = orders.length
  const conicGradient = useMemo(() => {
    if (total === 0) return 'var(--color-brand-border)'
    const active = STATUS_ORDER.filter((s) => counts[s] > 0)
    if (active.length === 0) return 'var(--color-brand-border)'
    let deg = 0
    const stops: string[] = []
    for (const status of active) {
      const span = (counts[status] / total) * 360
      stops.push(`${STATUS_COLORS[status]} ${deg}deg ${deg + span}deg`)
      deg += span
    }
    return `conic-gradient(${stops.join(', ')})`
  }, [counts, total])

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div
        className="relative w-[120px] h-[120px] rounded-full shrink-0 border border-brand-border"
        style={{ background: conicGradient }}
        aria-hidden
      >
        <div className="absolute inset-[18px] rounded-full bg-brand-black flex items-center justify-center border border-brand-border">
          <span className="text-lg font-display text-brand-white tabular-nums">{total}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2 text-xs w-full sm:w-auto">
        {STATUS_ORDER.map((status) => (
          <li key={status} className="flex items-center justify-between gap-4 min-w-0 sm:min-w-[200px]">
            <span className="flex items-center gap-2 text-brand-gray-light text-[11px] leading-tight min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: STATUS_COLORS[status] }}
              />
              {t(`order.status.${status}`)}
            </span>
            <span className="text-brand-white font-medium tabular-nums">{counts[status]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
