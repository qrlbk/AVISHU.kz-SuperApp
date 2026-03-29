import { type ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { cn } from '@/shared/utils'

interface DrawerProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  className?: string
  /** Extra panel classes (e.g. max-h) */
  panelClassName?: string
}

export function Drawer({
  isOpen,
  onClose,
  title,
  children,
  className,
  panelClassName,
}: DrawerProps) {
  const { t } = useTranslation()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  useEffect(() => {
    if (isOpen && panelRef.current) {
      const focusable = panelRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      focusable?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className={cn('fixed inset-0 z-50 flex flex-col justify-end', className)}>
      <button
        type="button"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm motion-safe:animate-modal-backdrop motion-reduce:opacity-100"
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'drawer-title' : undefined}
        className={cn(
          'relative z-10 w-full max-h-[min(92dvh,720px)] border-t border-brand-border bg-brand-black shadow-[0_-12px_48px_rgba(0,0,0,0.45)] motion-safe:animate-drawer-up motion-reduce:opacity-100 flex flex-col',
          'rounded-t-2xl sm:rounded-t-3xl',
          panelClassName
        )}
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between gap-4 px-6 pt-4 pb-2 shrink-0 border-b border-brand-border/80">
          {title ? (
            <h2
              id="drawer-title"
              className="text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-gray-light"
            >
              {title}
            </h2>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 text-brand-gray-light hover:text-brand-gold transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-6">
          {children}
        </div>
      </div>
    </div>
  )
}
