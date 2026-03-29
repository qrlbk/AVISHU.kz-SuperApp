import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { fetchOrganizations } from '@/entities/operations/api/organizations'
import { Card, MetricCard, Spinner } from '@/shared/ui'
import { computeOwnerRevenueBuckets, formatPrice } from '@/shared/utils'
import { isOrderActive, orderHasSlaRisk } from '@/shared/utils/orderSla'
import type { Organization } from '@/shared/types'

const UNASSIGNED_KEY = '__none__'

type OrgMetrics = { total: number; active: number; slaRisk: number }

function emptyMetrics(): OrgMetrics {
  return { total: 0, active: 0, slaRisk: 0 }
}

export function OwnerDashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { orders, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } = useOrdersStore()
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [orgsLoading, setOrgsLoading] = useState(true)

  useEffect(() => {
    if (user) {
      void loadOrders('owner', { userId: user.id })
      startRealtimeSubscription('owner', { userId: user.id })
    }
    return () => stopRealtimeSubscription()
  }, [user, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  useEffect(() => {
    void (async () => {
      try {
        const list = await fetchOrganizations()
        setOrgs(list)
      } catch {
        setOrgs([])
      } finally {
        setOrgsLoading(false)
      }
    })()
  }, [])

  const { byKey, orphanOrgIds } = useMemo(() => {
    const byKey: Record<string, OrgMetrics> = {}
    const ensure = (key: string) => {
      if (!byKey[key]) byKey[key] = emptyMetrics()
    }
    for (const o of orgs) ensure(o.id)
    ensure(UNASSIGNED_KEY)

    const orgIdSet = new Set(orgs.map((o) => o.id))
    const orphanSet = new Set<string>()

    for (const order of orders) {
      const key = order.organization_id ?? UNASSIGNED_KEY
      ensure(key)
      if (key !== UNASSIGNED_KEY && !orgIdSet.has(key)) {
        orphanSet.add(key)
      }
      const m = byKey[key]
      m.total += 1
      if (isOrderActive(order)) m.active += 1
      if (orderHasSlaRisk(order)) m.slaRisk += 1
    }

    return { byKey, orphanOrgIds: [...orphanSet].sort() }
  }, [orders, orgs])

  const slaBreachedGlobal = useMemo(() => orders.filter(orderHasSlaRisk).length, [orders])

  const revenue = useMemo(() => computeOwnerRevenueBuckets(orders), [orders])

  const orgRows = useMemo(() => {
    const sorted = [...orgs].sort((a, b) => a.name.localeCompare(b.name))
    return sorted.map((o) => ({
      key: o.id,
      name: o.name,
      slug: o.slug,
      metrics: byKey[o.id] ?? emptyMetrics(),
    }))
  }, [orgs, byKey])

  const unassigned = byKey[UNASSIGNED_KEY] ?? emptyMetrics()
  const showUnassigned = unassigned.total > 0

  if (orgsLoading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.dashboard.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('owner.dashboard.subtitle')}</p>
        <p className="text-xs text-brand-gray-light mt-2">{t('owner.dashboard.readOnly')}</p>
      </div>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light mb-3">
          {t('owner.dashboard.revenueSection')}
        </h3>
        <p className="text-xs text-brand-gray mb-4 max-w-2xl leading-relaxed">
          {t('owner.dashboard.revenueHint')}
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-brand-border">
          <MetricCard
            label={t('owner.dashboard.revenueToday')}
            value={formatPrice(revenue.today)}
            className="bg-brand-black"
          />
          <MetricCard
            label={t('owner.dashboard.revenueWeek')}
            value={formatPrice(revenue.week)}
            className="bg-brand-black"
          />
          <MetricCard
            label={t('owner.dashboard.revenueMonth')}
            value={formatPrice(revenue.month)}
            className="bg-brand-black"
          />
          <MetricCard
            label={t('owner.dashboard.revenueYear')}
            value={formatPrice(revenue.year)}
            className="bg-brand-black"
          />
        </div>
      </section>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card padding="md">
          <p className="text-[11px] uppercase tracking-widest text-brand-gray-light">
            {t('owner.dashboard.orgs')}
          </p>
          <p className="text-3xl font-display text-brand-white mt-2 tabular-nums">{orgs.length}</p>
        </Card>
        <Card padding="md">
          <p className="text-[11px] uppercase tracking-widest text-brand-gray-light">
            {t('owner.dashboard.ordersTotal')}
          </p>
          <p className="text-3xl font-display text-brand-white mt-2 tabular-nums">{orders.length}</p>
        </Card>
        <Card padding="md">
          <p className="text-[11px] uppercase tracking-widest text-brand-gray-light">
            {t('owner.dashboard.slaBreached')}
          </p>
          <p className="text-3xl font-display text-brand-gold mt-2 tabular-nums">{slaBreachedGlobal}</p>
        </Card>
      </div>

      <Card padding="md" className="overflow-x-auto">
        <h3 className="text-sm font-semibold text-brand-white mb-4">{t('owner.dashboard.orgMetrics')}</h3>
        <table className="w-full text-sm text-left text-brand-gray-light">
          <thead>
            <tr className="border-b border-brand-border text-[10px] uppercase tracking-widest text-brand-gray">
              <th className="pb-2 pr-4 font-semibold">{t('owner.dashboard.colOrganization')}</th>
              <th className="pb-2 pr-4 font-semibold tabular-nums">{t('owner.dashboard.colOrders')}</th>
              <th className="pb-2 pr-4 font-semibold tabular-nums">{t('owner.dashboard.colActive')}</th>
              <th className="pb-2 pr-4 font-semibold tabular-nums">{t('owner.dashboard.colSlaRisk')}</th>
              <th className="pb-2 font-semibold" />
            </tr>
          </thead>
          <tbody>
            {orgRows.map((row) => (
              <tr key={row.key} className="border-b border-brand-border/60">
                <td className="py-3 pr-4">
                  <span className="text-brand-white">{row.name}</span>
                  <span className="text-brand-gray text-xs ml-2">{row.slug}</span>
                </td>
                <td className="py-3 pr-4 tabular-nums">{row.metrics.total}</td>
                <td className="py-3 pr-4 tabular-nums">{row.metrics.active}</td>
                <td className="py-3 pr-4 tabular-nums text-brand-gold/90">{row.metrics.slaRisk}</td>
                <td className="py-3">
                  <Link
                    to={`/owner/orders?org=${encodeURIComponent(row.key)}`}
                    className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold hover:underline"
                  >
                    {t('owner.dashboard.viewOrders')} →
                  </Link>
                </td>
              </tr>
            ))}
            {orphanOrgIds.map((id) => {
              const m = byKey[id] ?? emptyMetrics()
              return (
                <tr key={id} className="border-b border-brand-border/60">
                  <td className="py-3 pr-4 text-brand-gray">{t('owner.dashboard.unknownOrg', { id: id.slice(0, 8) })}</td>
                  <td className="py-3 pr-4 tabular-nums">{m.total}</td>
                  <td className="py-3 pr-4 tabular-nums">{m.active}</td>
                  <td className="py-3 pr-4 tabular-nums text-brand-gold/90">{m.slaRisk}</td>
                  <td className="py-3">
                    <Link
                      to={`/owner/orders?org=${encodeURIComponent(id)}`}
                      className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold hover:underline"
                    >
                      {t('owner.dashboard.viewOrders')} →
                    </Link>
                  </td>
                </tr>
              )
            })}
            {showUnassigned ? (
              <tr className="border-b border-brand-border/60">
                <td className="py-3 pr-4 text-brand-white">{t('owner.dashboard.unassignedOrg')}</td>
                <td className="py-3 pr-4 tabular-nums">{unassigned.total}</td>
                <td className="py-3 pr-4 tabular-nums">{unassigned.active}</td>
                <td className="py-3 pr-4 tabular-nums text-brand-gold/90">{unassigned.slaRisk}</td>
                <td className="py-3">
                  <Link
                    to="/owner/orders?org=__none__"
                    className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold hover:underline"
                  >
                    {t('owner.dashboard.viewOrders')} →
                  </Link>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Card>

      <div className="flex flex-wrap gap-4">
        <Link
          to="/owner/orders"
          className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('owner.nav.orders')} →
        </Link>
        <Link
          to="/owner/alerts"
          className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('owner.nav.alerts')} →
        </Link>
        <Link
          to="/owner/staff"
          className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('owner.nav.staff')} →
        </Link>
        <Link
          to="/owner/activity"
          className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('owner.nav.activity')} →
        </Link>
      </div>
    </div>
  )
}
