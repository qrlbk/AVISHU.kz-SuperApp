import { useTranslation } from 'react-i18next'
import type { OrderStatus } from '@/shared/types'
import { cn } from '@/shared/utils'

/** Matches @theme --color-status-* in index.css */
const statusStyles: Record<OrderStatus, string> = {
  created:
    'border border-status-created/30 bg-status-created/10 text-status-created',
  accepted:
    'border border-status-accepted/35 bg-status-accepted/10 text-status-accepted',
  queued_for_production:
    'border border-status-queued/35 bg-status-queued/10 text-status-queued',
  in_production:
    'border border-status-production/40 bg-status-production/12 text-status-production',
  ready:
    'border border-status-ready/35 bg-status-ready/10 text-status-ready',
  cancelled:
    'border border-status-cancelled/40 bg-status-cancelled/10 text-status-cancelled',
}

interface BadgeProps {
  status: OrderStatus
  className?: string
}

export function Badge({ status, className }: BadgeProps) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center px-3 py-1 text-[11px] font-semibold uppercase tracking-widest max-w-full text-center leading-tight whitespace-normal',
        statusStyles[status],
        className
      )}
    >
      {t(`order.status.${status}`)}
    </span>
  )
}
