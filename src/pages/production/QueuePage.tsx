import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import {
  fetchNormFabricsForProduct,
  reportProductionFabricVariance,
  type NormFabricOption,
} from '@/entities/operations/api/fabricVariance'
import { getNextStatus, getActionLabelKey } from '@/entities/order/model/fsm'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import { formatDate, formatPrice, timeAgo } from '@/shared/utils'
import type { Order, OrderStatus } from '@/shared/types'
import { cn } from '@/shared/utils'

const COLUMN_DEFS: {
  id: string
  titleKey: string
  headerClass: string
  shellClass: string
}[] = [
  {
    id: 'queue',
    titleKey: 'production.queue.colQueue',
    headerClass: 'text-amber-400/95',
    shellClass: 'border-amber-500/30',
  },
  {
    id: 'progress',
    titleKey: 'production.queue.colProgress',
    headerClass: 'text-brand-gold',
    shellClass: 'border-brand-gold/40',
  },
  {
    id: 'done',
    titleKey: 'production.queue.colDone',
    headerClass: 'text-emerald-400/90',
    shellClass: 'border-emerald-500/30',
  },
]

function KanbanCard({
  order,
  onAdvance,
  featured,
  onVarianceReported,
}: {
  order: Order
  onAdvance?: () => void
  featured?: boolean
  onVarianceReported?: () => void
}) {
  const { t } = useTranslation()
  const actionKey = getActionLabelKey(order.status, 'production')
  const canReportVariance =
    (order.status === 'in_production' || order.status === 'ready') && Boolean(order.product_id)

  const [normFabrics, setNormFabrics] = useState<NormFabricOption[]>([])
  const [normsLoading, setNormsLoading] = useState(false)
  const [varFabricId, setVarFabricId] = useState('')
  const [varExtra, setVarExtra] = useState('')
  const [varReason, setVarReason] = useState('')
  const [varSaving, setVarSaving] = useState(false)
  const [varMessage, setVarMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const loadNorms = useCallback(async () => {
    if (!order.product_id) return
    setNormsLoading(true)
    setVarMessage(null)
    try {
      const rows = await fetchNormFabricsForProduct(order.product_id)
      setNormFabrics(rows)
      setVarFabricId((id) => {
        if (id && rows.some((r) => r.fabric_id === id)) return id
        return rows[0]?.fabric_id ?? ''
      })
    } catch {
      setNormFabrics([])
      setVarFabricId('')
    } finally {
      setNormsLoading(false)
    }
  }, [order.product_id])

  useEffect(() => {
    if (!canReportVariance) {
      setNormFabrics([])
      setVarFabricId('')
      return
    }
    void loadNorms()
  }, [canReportVariance, loadNorms])

  const submitVariance = async (e: React.FormEvent) => {
    e.preventDefault()
    const extra = Number(varExtra)
    if (!varFabricId || !Number.isFinite(extra) || extra <= 0) return
    setVarSaving(true)
    setVarMessage(null)
    try {
      const res = await reportProductionFabricVariance({
        orderId: order.id,
        fabricId: varFabricId,
        extraMeters: extra,
        reason: varReason.trim() || null,
      })
      if (!res.ok) {
        setVarMessage({ type: 'err', text: res.error ?? t('production.queue.fabricVarianceError') })
        return
      }
      setVarExtra('')
      setVarReason('')
      setVarMessage({ type: 'ok', text: t('production.queue.fabricVarianceSuccess') })
      onVarianceReported?.()
    } catch {
      setVarMessage({ type: 'err', text: t('production.queue.fabricVarianceError') })
    } finally {
      setVarSaving(false)
    }
  }

  return (
    <article
      className={cn(
        'border bg-brand-surface p-4 space-y-3 motion-safe:animate-slide-up-sm shrink-0',
        featured
          ? 'border-2 border-brand-gold shadow-[0_0_0_1px_rgba(201,169,110,0.15)]'
          : 'border-brand-border'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-bold uppercase tracking-wider text-brand-white leading-snug min-w-0">
          {order.product?.title ?? t('common.product')}
        </h4>
        {featured && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-brand-gold whitespace-nowrap shrink-0">
            {t('production.queue.active')}
          </span>
        )}
      </div>
      <p className="text-[11px] text-brand-gray break-words">
        #{order.id.slice(0, 8)} · {timeAgo(order.created_at)} · {formatPrice(order.total_amount)}
      </p>
      {order.sla_target_at && order.status !== 'ready' ? (
        <p
          className={
            order.sla_breached_at
              ? 'text-[10px] text-red-400 font-semibold uppercase tracking-wider'
              : 'text-[10px] text-brand-gray'
          }
        >
          SLA {formatDate(order.sla_target_at)}
        </p>
      ) : null}
      {actionKey && onAdvance ? (
        <Button
          size={featured ? 'lg' : 'md'}
          fullWidth
          className={cn(
            featured &&
              'bg-production-action text-brand-black hover:bg-production-pulse font-bold tracking-widest whitespace-normal text-center leading-tight'
          )}
          onClick={onAdvance}
        >
          {t(actionKey)}
        </Button>
      ) : (
        <p className="text-[11px] font-semibold uppercase tracking-widest text-status-ready py-2 text-center border border-brand-border leading-tight">
          {t('production.queue.completed')}
        </p>
      )}

      {canReportVariance ? (
        <Card padding="sm" className="space-y-2 border-brand-border/80 bg-brand-black/30">
          <h5 className="text-[10px] font-bold uppercase tracking-widest text-brand-gold">
            {t('production.queue.fabricVarianceTitle')}
          </h5>
          {normsLoading ? (
            <p className="text-[10px] text-brand-gray">{t('production.queue.fabricVarianceLoading')}</p>
          ) : normFabrics.length === 0 ? (
            <p className="text-[10px] text-brand-gray">{t('production.queue.fabricVarianceNoNorms')}</p>
          ) : (
            <form onSubmit={submitVariance} className="space-y-2">
              <div>
                <label className="text-[9px] uppercase text-brand-gray block mb-0.5">
                  {t('production.queue.fabricVarianceFabric')}
                </label>
                <select
                  value={varFabricId}
                  onChange={(e) => setVarFabricId(e.target.value)}
                  className="w-full bg-brand-surface border border-brand-border text-[11px] text-brand-white px-2 py-1.5 rounded-sm"
                >
                  {normFabrics.map((f) => (
                    <option key={f.fabric_id} value={f.fabric_id}>
                      {f.name} ({f.planned_meters}m {t('production.queue.fabricVarianceNormHint')})
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label={t('production.queue.fabricVarianceExtra')}
                value={varExtra}
                onChange={(e) => setVarExtra(e.target.value)}
                required
                inputMode="decimal"
                className="[&_label]:text-[9px] [&_input]:text-[11px] [&_input]:py-1.5"
              />
              <Input
                label={t('production.queue.fabricVarianceReason')}
                value={varReason}
                onChange={(e) => setVarReason(e.target.value)}
                className="[&_label]:text-[9px] [&_input]:text-[11px] [&_input]:py-1.5"
              />
              {varMessage ? (
                <p
                  className={cn(
                    'text-[10px]',
                    varMessage.type === 'ok' ? 'text-emerald-400/90' : 'text-red-400/90'
                  )}
                >
                  {varMessage.text}
                </p>
              ) : null}
              <Button type="submit" size="sm" fullWidth isLoading={varSaving} className="text-[10px]">
                {t('production.queue.fabricVarianceSubmit')}
              </Button>
            </form>
          )}
        </Card>
      ) : null}
    </article>
  )
}

export function QueuePage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const {
    orders,
    isLoading,
    loadOrders,
    transitionOrder,
    startRealtimeSubscription,
    stopRealtimeSubscription,
  } = useOrdersStore()

  useEffect(() => {
    if (user) {
      loadOrders('production', {
        userId: user.id,
        unitId: user.production_unit_id ?? undefined,
      })
      startRealtimeSubscription('production', {
        userId: user.id,
        unitId: user.production_unit_id ?? undefined,
      })
    }
    return () => stopRealtimeSubscription()
  }, [user, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  const { queued, inProgress, ready } = useMemo(() => {
    const q = orders.filter((o) => o.status === 'queued_for_production')
    const p = orders.filter((o) => o.status === 'in_production')
    const r = orders
      .filter((o) => o.status === 'ready')
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      )
      .slice(0, 24)
    return { queued: q, inProgress: p, ready: r }
  }, [orders])

  const handleTransition = async (orderId: string, currentStatus: OrderStatus) => {
    if (!user) return
    const next = getNextStatus(currentStatus, 'production')
    if (!next) return
    try {
      await transitionOrder(orderId, next, user.id, 'production')
    } catch (err) {
      console.error('Transition failed:', err)
    }
  }

  const columns: { meta: (typeof COLUMN_DEFS)[number]; items: Order[] }[] = [
    { meta: COLUMN_DEFS[0], items: queued },
    { meta: COLUMN_DEFS[1], items: inProgress },
    { meta: COLUMN_DEFS[2], items: ready },
  ]

  if (isLoading) {
    return <Spinner className="py-20" />
  }

  const isEmpty = orders.length === 0

  return (
    <div className="space-y-8 motion-safe:animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-brand-gray">
            {t('production.queue.boardTitle')}
          </h2>
          <p className="mt-1 text-sm text-brand-gray-light leading-relaxed">
            {t('production.queue.boardSubtitle')}
          </p>
        </div>
        <span className="text-xs text-brand-gray-light bg-brand-surface px-3 py-1 border border-brand-border shrink-0">
          {t('production.queue.ordersLoaded', { count: orders.length })}
        </span>
      </div>

      {isEmpty ? (
        <div className="text-center py-24 border border-brand-border">
          <p className="text-brand-gray text-sm uppercase tracking-widest">{t('production.queue.empty')}</p>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory md:grid md:grid-cols-3 md:overflow-visible md:pb-0">
          {columns.map(({ meta, items }) => (
            <section
              key={meta.id}
              className={cn(
                'min-w-[min(100%,320px)] flex-1 snap-start flex flex-col border bg-brand-black/40',
                meta.shellClass
              )}
              aria-labelledby={`col-${meta.id}`}
            >
              <header
                id={`col-${meta.id}`}
                className={cn(
                  'px-4 py-3 border-b border-brand-border flex items-center justify-between gap-2',
                  meta.headerClass
                )}
              >
                <h3 className="text-[11px] font-bold uppercase tracking-[0.28em] leading-tight">
                  {t(meta.titleKey)}
                </h3>
                <span className="text-[11px] tabular-nums text-brand-gray-light">{items.length}</span>
              </header>
              <div className="p-3 space-y-3 flex-1 min-h-[200px] max-h-[70vh] overflow-y-auto">
                {items.length === 0 ? (
                  <p className="text-center text-[11px] text-brand-gray uppercase tracking-widest py-10">
                    {t('production.queue.colEmpty')}
                  </p>
                ) : (
                  items.map((order, idx) => (
                    <KanbanCard
                      key={order.id}
                      order={order}
                      featured={meta.id === 'progress' && idx === 0}
                      onAdvance={
                        order.status === 'ready'
                          ? undefined
                          : () => handleTransition(order.id, order.status)
                      }
                      onVarianceReported={() => {
                        if (user) {
                          void loadOrders('production', {
                            userId: user.id,
                            unitId: user.production_unit_id ?? undefined,
                          })
                        }
                      }}
                    />
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
