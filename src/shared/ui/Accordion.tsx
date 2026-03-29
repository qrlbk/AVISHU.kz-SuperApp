import { type ReactNode, useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/utils'

interface AccordionItemProps {
  id: string
  title: string
  children: ReactNode
  defaultOpen?: boolean
}

export function AccordionItem({
  id,
  title,
  children,
  defaultOpen = false,
}: AccordionItemProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = `${id}-panel`
  const btnId = `${id}-btn`

  return (
    <div className="border-b border-brand-border last:border-b-0">
      <button
        type="button"
        id={btnId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 py-4 text-left focus-visible:outline-none focus-visible:text-brand-gold group"
      >
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-white group-hover:text-brand-gold transition-colors">
          {title}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-brand-gray shrink-0 motion-safe:transition-transform motion-safe:duration-300',
            open && 'rotate-180 text-brand-gold'
          )}
          strokeWidth={1.5}
          aria-hidden
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={btnId}
        aria-hidden={!open}
        className={cn(
          'overflow-hidden motion-safe:transition-[max-height,opacity] motion-safe:duration-300 motion-safe:ease-out',
          open
            ? 'max-h-[800px] opacity-100 pb-4'
            : 'max-h-0 opacity-0 pointer-events-none'
        )}
      >
        <div className="text-sm text-brand-gray leading-relaxed pr-2">{children}</div>
      </div>
    </div>
  )
}

interface AccordionProps {
  children: ReactNode
  className?: string
}

/** Use AccordionItem as children. Root provides stable prefix for ids. */
export function Accordion({ children, className }: AccordionProps) {
  const uid = useId().replace(/:/g, '')
  return (
    <div className={cn('border-t border-brand-border', className)} data-accordion={uid}>
      {children}
    </div>
  )
}
