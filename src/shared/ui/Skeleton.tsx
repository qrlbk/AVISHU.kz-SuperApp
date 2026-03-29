import { cn } from '@/shared/utils'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'rounded-sm overflow-hidden skeleton-shimmer',
        className
      )}
    />
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-brand-black">
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-3 w-[75%]" />
        <Skeleton className="h-3 w-[33%]" />
      </div>
    </div>
  )
}

export function OrderCardSkeleton() {
  return (
    <div className="border border-brand-border bg-brand-surface p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-3 w-[50%]" />
          <Skeleton className="h-3 w-[25%]" />
        </div>
        <Skeleton className="h-5 w-16" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="w-3 h-3 rounded-full" />
        <Skeleton className="h-px flex-1" />
        <Skeleton className="w-3 h-3 rounded-full" />
        <Skeleton className="h-px flex-1" />
        <Skeleton className="w-3 h-3 rounded-full" />
      </div>
    </div>
  )
}

export function MetricSkeleton() {
  return (
    <div className="border border-brand-border bg-brand-black p-6 space-y-3">
      <Skeleton className="h-2.5 w-[50%]" />
      <Skeleton className="h-7 w-[66%]" />
      <Skeleton className="h-2.5 w-[33%]" />
    </div>
  )
}
