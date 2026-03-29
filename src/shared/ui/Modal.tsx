import { type ReactNode, useEffect } from 'react'
import { cn } from '@/shared/utils'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  className?: string
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm motion-safe:animate-modal-backdrop motion-reduce:opacity-100"
        onClick={onClose}
        aria-hidden
      />
      <div
        className={cn(
          'relative z-10 w-full max-w-md border border-brand-border bg-brand-black p-8 motion-safe:animate-modal-panel motion-reduce:opacity-100',
          className
        )}
      >
        {title && (
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-brand-gray-light mb-6">
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  )
}
