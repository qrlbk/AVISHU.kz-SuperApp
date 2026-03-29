import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { Card, Badge, Spinner } from '@/shared/ui'
import { formatPrice, formatDate, timeAgo } from '@/shared/utils'

export function WarehouseOrdersPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { orders, isLoading, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } =
    useOrdersStore()

  const orgId = user?.organization_id ?? null

  useEffect(() => {
    if (user && orgId) {
      void loadOrders('warehouse', { userId: user.id, organizationId: orgId })
      startRealtimeSubscription('warehouse', { userId: user.id, organizationId: orgId })
    }
    return () => stopRealtimeSubscription()
  }, [user, orgId, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('warehouse.orders.noOrg')}</p>
  }

  if (isLoading) {
    return <Spinner className="py-20" />
  }

  const sorted = [...orders].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('warehouse.orders.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('warehouse.orders.subtitle')}</p>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-brand-gray text-center py-16">{t('warehouse.orders.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((order) => (
            <li key={order.id}>
              <Card padding="sm" className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-white truncate">
                      {order.product?.title ?? t('common.product')}
                    </p>
                    <p className="text-[11px] text-brand-gray mt-0.5 truncate">
                      {order.client?.full_name ?? t('common.client')}
                    </p>
                  </div>
                  <Badge status={order.status} className="shrink-0" />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-brand-gray-light">
                  <span className="tabular-nums">{formatPrice(order.total_amount)}</span>
                  <span>{timeAgo(order.created_at)}</span>
                  {order.sla_target_at ? (
                    <span className="text-brand-gray">{formatDate(order.sla_target_at)} SLA</span>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
