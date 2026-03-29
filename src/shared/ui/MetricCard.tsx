import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/shared/utils'

interface MetricCardProps {
  label: string
  value: string | number
  subtitle?: string
  /** e.g. "+12% vs last week" — positive tints green, negative red */
  trend?: { label: string; positive: boolean }
  className?: string
}

export function MetricCard({ label, value, subtitle, trend, className }: MetricCardProps) {
  return (
    <div
      className={cn(
        'border border-brand-border bg-brand-surface p-6',
        className
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-gray-light leading-tight line-clamp-2">
        {label}
      </p>
      <p className="mt-2 text-3xl font-light tracking-tight text-brand-white font-display">
        {value}
      </p>
      {subtitle && (
        <p className="mt-1 text-xs text-brand-gray">{subtitle}</p>
      )}
      {trend && (
        <p
          className={cn(
            'mt-3 flex items-start gap-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider max-w-full',
            trend.positive ? 'text-brand-success' : 'text-brand-danger'
          )}
        >
          {trend.positive ? (
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} aria-hidden />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} aria-hidden />
          )}
          <span className="leading-tight line-clamp-2 break-words">{trend.label}</span>
        </p>
      )}
    </div>
  )
}
