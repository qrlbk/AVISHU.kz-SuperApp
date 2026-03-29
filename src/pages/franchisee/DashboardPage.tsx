import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { MetricCard, Card, Badge, Button } from '@/shared/ui'
import { formatPrice, timeAgo } from '@/shared/utils'
import { SalesSparkline, StatusDonut } from './DashboardCharts'
import { useRevenueSeries } from './useRevenueSeries'

export function DashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { orders, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } = useOrdersStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      loadOrders('franchisee', { userId: user.id })
      startRealtimeSubscription('franchisee', { userId: user.id })
    }
    return () => stopRealtimeSubscription()
  }, [user, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  const todayOrders = orders.filter(
    (o) => new Date(o.created_at).toDateString() === new Date().toDateString()
  )
  const newOrders = orders.filter((o) => o.status === 'created')
  const revenue = todayOrders.reduce((sum, o) => sum + Number(o.total_amount), 0)

  const yesterday = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    return d.toDateString()
  }, [])
  const yesterdayOrders = orders.filter(
    (o) => new Date(o.created_at).toDateString() === yesterday
  )

  const { values: revenueSeries } = useRevenueSeries(orders)
  const revenueTrend = useMemo(() => {
    if (revenueSeries.length < 2) return undefined
    const last = revenueSeries[revenueSeries.length - 1]
    const prevAvg =
      revenueSeries.slice(0, -1).reduce((a, b) => a + b, 0) /
      Math.max(revenueSeries.length - 1, 1)
    if (prevAvg === 0 && last === 0) return undefined
    const pct =
      prevAvg === 0 ? 100 : Math.round(((last - prevAvg) / Math.max(prevAvg, 1)) * 100)
    return {
      label: t('franchisee.dashboard.revenueTrend', {
        pct: `${pct >= 0 ? '+' : ''}${pct}`,
      }),
      positive: last >= prevAvg,
    }
  }, [revenueSeries, t])

  const ordersTrend =
    todayOrders.length === 0 && yesterdayOrders.length === 0
      ? undefined
      : (() => {
          const diff = todayOrders.length - yesterdayOrders.length
          return {
            label: t('franchisee.dashboard.ordersTrend', {
              diff: `${diff > 0 ? '+' : ''}${diff}`,
            }),
            positive: todayOrders.length >= yesterdayOrders.length,
          }
        })()

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-10 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('franchisee.dashboard.title')}</h2>
        <p className="mt-1 text-sm text-brand-gray">{t('franchisee.dashboard.subtitle')}</p>
      </div>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light mb-4">
          {t('franchisee.dashboard.liveMetrics')}
        </h3>
        <div className="grid grid-cols-2 gap-px bg-brand-border">
          <MetricCard
            label={t('franchisee.dashboard.revenueToday')}
            value={formatPrice(revenue)}
            trend={revenueTrend}
            className="bg-brand-black"
          />
          <MetricCard
            label={t('franchisee.dashboard.ordersToday')}
            value={todayOrders.length}
            subtitle={t('franchisee.dashboard.newCount', { count: newOrders.length })}
            trend={ordersTrend}
            className="bg-brand-black"
          />
        </div>
      </section>

      <section className="relative">
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('franchisee.dashboard.targets')}
          </h3>
          <span className="text-[11px] uppercase tracking-widest text-brand-gray bg-brand-surface border border-dashed border-brand-border px-2 py-0.5">
            {t('common.demo')}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-px bg-brand-border opacity-60">
          <MetricCard
            label={t('franchisee.dashboard.planCompletion')}
            value="73%"
            subtitle={t('franchisee.dashboard.planTarget')}
            trend={{ label: t('franchisee.dashboard.trendPriorMonth'), positive: true }}
            className="bg-brand-black"
          />
          <MetricCard
            label={t('franchisee.dashboard.newClients')}
            value="8"
            subtitle={t('franchisee.dashboard.thisWeek')}
            trend={{ label: t('franchisee.dashboard.trendPriorWeek'), positive: true }}
            className="bg-brand-black"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-brand-border">
        <div className="bg-brand-black p-6 space-y-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('franchisee.dashboard.salesTrend')}
          </h3>
          <p className="text-xs text-brand-gray leading-relaxed">{t('franchisee.dashboard.salesTrendHint')}</p>
          <SalesSparkline values={revenueSeries} />
        </div>
        <div className="bg-brand-black p-6 space-y-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('franchisee.dashboard.pipeline')}
          </h3>
          <p className="text-xs text-brand-gray leading-relaxed">{t('franchisee.dashboard.pipelineHint')}</p>
          <StatusDonut orders={orders} />
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4 gap-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('franchisee.dashboard.recentOrders')}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/franchisee/orders', { viewTransition: true })}
            className="shrink-0"
          >
            {t('franchisee.dashboard.viewAll')}
          </Button>
        </div>

        {orders.length === 0 ? (
          <div className="text-center py-16 border border-brand-border">
            <p className="text-sm text-brand-gray">{t('franchisee.dashboard.noOrders')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 5).map((order) => (
              <Card
                key={order.id}
                padding="sm"
                onClick={() => navigate('/franchisee/orders', { viewTransition: true })}
                className="flex items-center justify-between motion-safe:animate-slide-up-sm gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 bg-brand-surface border border-brand-border flex items-center justify-center shrink-0">
                    <span className="text-[11px] font-bold text-brand-gold">
                      {order.product?.title?.charAt(0) ?? '?'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-white truncate">
                      {order.product?.title ?? t('common.product')}
                    </p>
                    <p className="text-[11px] text-brand-gray">{timeAgo(order.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs text-brand-white">{formatPrice(order.total_amount)}</span>
                  <Badge status={order.status} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
