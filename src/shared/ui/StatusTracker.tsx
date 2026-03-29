import { useTranslation } from 'react-i18next'
import type { OrderStatus } from '@/shared/types'
import { cn } from '@/shared/utils'

const CLIENT_STEPS: { labelKey: string; statuses: OrderStatus[] }[] = [
  { labelKey: 'client.tracker.placed', statuses: ['created'] },
  {
    labelKey: 'client.tracker.atelier',
    statuses: ['accepted', 'queued_for_production', 'in_production'],
  },
  { labelKey: 'client.tracker.ready', statuses: ['ready'] },
]

interface StatusTrackerProps {
  currentStatus: OrderStatus
  className?: string
}

export function StatusTracker({ currentStatus, className }: StatusTrackerProps) {
  const { t } = useTranslation()
  const currentIndex = CLIENT_STEPS.findIndex((step) =>
    step.statuses.includes(currentStatus)
  )

  if (currentStatus === 'cancelled') {
    return (
      <p className={cn('text-center text-[11px] font-semibold uppercase tracking-widest text-status-cancelled', className)}>
        {t('client.tracker.cancelled')}
      </p>
    )
  }

  return (
    <div className={cn('flex items-center justify-between w-full', className)}>
      {CLIENT_STEPS.map((step, index) => {
        const isActive = index <= currentIndex
        const isCurrent = index === currentIndex
        return (
          <div key={step.labelKey} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-1">
              <div
                className={cn(
                  'w-3 h-3 rounded-full transition-all duration-500',
                  isActive ? 'bg-brand-gold scale-125' : 'bg-brand-border',
                  isCurrent && 'ring-4 ring-brand-gold/20'
                )}
              />
              <span
                className={cn(
                  'mt-3 text-[9px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] sm:tracking-widest transition-colors text-center px-0.5 leading-tight line-clamp-2',
                  isActive ? 'text-brand-gold' : 'text-brand-gray'
                )}
              >
                {t(step.labelKey)}
              </span>
            </div>
            {index < CLIENT_STEPS.length - 1 && (
              <div
                className={cn(
                  'h-px flex-1 -mt-5 mx-2 transition-all duration-500',
                  index < currentIndex ? 'bg-brand-gold' : 'bg-brand-border'
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
