import type { ReactNode } from 'react'
import { cn } from '@/shared/utils'

interface CardProps {
  children: ReactNode
  className?: string
  onClick?: () => void
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddings = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
}

export function Card({ children, className, onClick, padding = 'md' }: CardProps) {
  return (
    <div
      className={cn(
        'border border-brand-border bg-brand-surface',
        paddings[padding],
        onClick && 'cursor-pointer hover:border-brand-gray transition-colors duration-200',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
