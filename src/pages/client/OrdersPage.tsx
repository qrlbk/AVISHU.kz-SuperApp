import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { Card, Badge, Button, StatusTracker, OrderCardSkeleton } from '@/shared/ui'
import { formatPrice, timeAgo } from '@/shared/utils'

export function ClientOrdersPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { orders, isLoading, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } = useOrdersStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      loadOrders('client', { userId: user.id })
      startRealtimeSubscription('client', { userId: user.id })
    }
    return () => stopRealtimeSubscription()
  }, [user, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  return (
    <div className="px-6 py-8">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light mb-8">
        {t('client.orders.title')}
      </h2>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <p className="text-lg font-display text-brand-white">{t('client.orders.empty')}</p>
          <p className="text-sm text-brand-gray">{t('client.orders.emptyHint')}</p>
          <Button
            variant="secondary"
            onClick={() => navigate('/client', { viewTransition: true })}
            className="whitespace-normal text-center"
          >
            {t('client.orders.viewCatalog')}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card
              key={order.id}
              padding="lg"
              className="motion-safe:animate-slide-up-sm"
            >
              <div className="flex items-start justify-between mb-6 gap-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-brand-white">
                    {order.product?.title ?? t('common.product')}
                  </h3>
                  <p className="mt-1 text-xs text-brand-gray">{timeAgo(order.created_at)}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge status={order.status} />
                  <p className="mt-2 text-sm text-brand-white">
                    {formatPrice(order.total_amount)}
                  </p>
                </div>
              </div>

              <StatusTracker currentStatus={order.status} />
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
