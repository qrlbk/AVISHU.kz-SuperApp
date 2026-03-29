import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/utils'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-2',
  lg: 'w-12 h-12 border-3',
}

export function Spinner({ size = 'md', className }: SpinnerProps) {
  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div
        className={cn(
          'rounded-full border-brand-gold border-t-transparent animate-spin motion-reduce:animate-none',
          sizes[size]
        )}
      />
    </div>
  )
}

export function FullPageSpinner() {
  const { t } = useTranslation()
  return (
    <div
      className="flex items-center justify-center min-h-screen bg-brand-black"
      role="status"
      aria-live="polite"
      aria-label={t('common.loading')}
    >
      <Spinner size="lg" />
    </div>
  )
}
