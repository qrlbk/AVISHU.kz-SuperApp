import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { Card, Badge, Button, Spinner } from '@/shared/ui'
import { formatPrice, formatDate, timeAgo } from '@/shared/utils'
import { countProductFabricNormsForProduct } from '@/entities/operations/api/inventory'
import { getNextStatus, getActionLabelKey, canCancelOrder } from '@/entities/order/model/fsm'
import type { OrderStatus } from '@/shared/types'

const KANBAN_COLUMNS: { status: OrderStatus; titleKey: string }[] = [
  { status: 'created', titleKey: 'manager.orders.colNew' },
  { status: 'accepted', titleKey: 'manager.orders.colAccepted' },
  { status: 'queued_for_production', titleKey: 'manager.orders.colProduction' },
  { status: 'ready', titleKey: 'manager.orders.colReady' },
  { status: 'cancelled', titleKey: 'manager.orders.colCancelled' },
]

export function ManagerOrdersPage() {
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

  const orgId = user?.organization_id ?? null

  useEffect(() => {
    if (user && orgId) {
      loadOrders('manager', { userId: user.id, organizationId: orgId })
      startRealtimeSubscription('manager', { userId: user.id, organizationId: orgId })
    }
    return () => stopRealtimeSubscription()
  }, [user, orgId, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  const handleTransition = async (orderId: string, currentStatus: OrderStatus) => {
    if (!user) return
    const next = getNextStatus(currentStatus, 'manager')
    if (!next) return
    const order = orders.find((o) => o.id === orderId)
    if (next === 'queued_for_production' && order?.product_id) {
      try {
        const n = await countProductFabricNormsForProduct(order.product_id)
        if (n === 0 && !window.confirm(t('manager.orders.noNormsConfirm'))) return
      } catch {
        if (!window.confirm(t('manager.orders.noNormsConfirm'))) return
      }
    }
    try {
      const setOrg =
        order && order.status === 'created' && next === 'accepted'
          ? { setOrganizationId: user.organization_id ?? null }
          : undefined
      await transitionOrder(orderId, next, user.id, 'manager', setOrg)
    } catch (err) {
      console.error('Transition failed:', err)
    }
  }

  const handleCancel = async (orderId: string, currentStatus: OrderStatus) => {
    if (!user || !canCancelOrder(currentStatus, 'manager')) return
    if (!window.confirm(t('order.action.cancelConfirm'))) return
    try {
      await transitionOrder(orderId, 'cancelled', user.id, 'manager')
    } catch (err) {
      console.error('Cancel failed:', err)
    }
  }

  if (!orgId) {
    return <p className="text-sm text-brand-gray">No organization assigned.</p>
  }

  if (isLoading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h2 className="text-2xl font-display font-light text-brand-white">{t('manager.orders.title')}</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 stagger-fade-in-up">
        {KANBAN_COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => {
            if (col.status === 'cancelled') return o.status === 'cancelled'
            if (o.status === 'cancelled') return false
            if (col.status === 'queued_for_production') {
              return o.status === 'queued_for_production' || o.status === 'in_production'
            }
            return o.status === col.status
          })

          return (
            <div key={col.status}>
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-brand-border gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-gray-light leading-tight">
                  {t(col.titleKey)}
                </h3>
                <span className="text-[11px] text-brand-gray bg-brand-surface px-2 py-1 shrink-0 tabular-nums">
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.map((order) => {
                  const actionKey = getActionLabelKey(order.status, 'manager')
                  const late =
                    order.sla_target_at &&
                    order.status !== 'ready' &&
                    order.status !== 'cancelled' &&
                    new Date(order.sla_target_at).getTime() < Date.now()
                  return (
                    <Card key={order.id} padding="sm" className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wider text-brand-white">
                            {order.product?.title ?? t('common.product')}
                          </p>
                          <p className="text-[11px] text-brand-gray mt-1 truncate">
                            {order.client?.full_name ?? t('common.client')}
                          </p>
                        </div>
                        <Badge status={order.status} className="shrink-0" />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-brand-gray-light tabular-nums">
                          {formatPrice(order.total_amount)}
                        </span>
                        <span className="text-[11px] text-brand-gray shrink-0">{timeAgo(order.created_at)}</span>
                      </div>

                      {order.sla_target_at ? (
                        <p
                          className={
                            late || order.sla_breached_at
                              ? 'text-[10px] text-red-400'
                              : 'text-[10px] text-brand-gray'
                          }
                        >
                          SLA: {formatDate(order.sla_target_at)}
                        </p>
                      ) : null}

                      <div className="space-y-2">
                        {actionKey ? (
                          <Button
                            size="sm"
                            fullWidth
                            onClick={() => handleTransition(order.id, order.status)}
                            className="whitespace-normal text-center leading-tight"
                          >
                            {t(actionKey)}
                          </Button>
                        ) : null}
                        {canCancelOrder(order.status, 'manager') ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            fullWidth
                            onClick={() => handleCancel(order.id, order.status)}
                            className="whitespace-normal text-center leading-tight hover:border-red-400/40 hover:text-red-300"
                          >
                            {t('order.action.cancel')}
                          </Button>
                        ) : null}
                      </div>
                    </Card>
                  )
                })}

                {colOrders.length === 0 && (
                  <p className="text-center text-[11px] text-brand-gray py-8">{t('manager.orders.emptyCol')}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
