import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import { fetchOrganizations } from '@/entities/operations/api/organizations'
import { Card, Badge, Spinner } from '@/shared/ui'
import { formatPrice, formatDate, timeAgo } from '@/shared/utils'
import type { OrderStatus, Organization } from '@/shared/types'

const COLS: { status: OrderStatus | 'pipeline'; titleKey: string }[] = [
  { status: 'created', titleKey: 'franchisee.orders.colNew' },
  { status: 'accepted', titleKey: 'franchisee.orders.colAccepted' },
  { status: 'pipeline', titleKey: 'franchisee.orders.colProduction' },
  { status: 'ready', titleKey: 'franchisee.orders.colReady' },
  { status: 'cancelled', titleKey: 'owner.orders.colCancelled' },
]

const UNASSIGNED = '__none__'

export function OwnerOrdersPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const orgParam = searchParams.get('org')
  const { orders, isLoading, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } =
    useOrdersStore()
  const [orgs, setOrgs] = useState<Organization[]>([])

  useEffect(() => {
    if (user) {
      void loadOrders('owner', { userId: user.id })
      startRealtimeSubscription('owner', { userId: user.id })
    }
    return () => stopRealtimeSubscription()
  }, [user, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  useEffect(() => {
    void fetchOrganizations()
      .then(setOrgs)
      .catch(() => setOrgs([]))
  }, [])

  const filteredOrders = useMemo(() => {
    if (!orgParam) return orders
    if (orgParam === UNASSIGNED) return orders.filter((o) => o.organization_id == null)
    return orders.filter((o) => o.organization_id === orgParam)
  }, [orders, orgParam])

  const orgNameById = useMemo(() => {
    const m = new Map<string, string>()
    for (const o of orgs) m.set(o.id, o.name)
    return m
  }, [orgs])

  const filterLabel = useMemo(() => {
    if (!orgParam) return null
    if (orgParam === UNASSIGNED) return t('owner.dashboard.unassignedOrg')
    return orgNameById.get(orgParam) ?? orgParam.slice(0, 8)
  }, [orgParam, orgNameById, t])

  const byCol = useMemo(() => {
    return (col: (typeof COLS)[0]) => {
      if (col.status === 'pipeline') {
        return filteredOrders.filter(
          (o) =>
            o.status !== 'cancelled' &&
            (o.status === 'queued_for_production' || o.status === 'in_production')
        )
      }
      return filteredOrders.filter((o) => o.status === col.status)
    }
  }, [filteredOrders])

  const setOrgFilter = (value: string) => {
    const next = new URLSearchParams(searchParams)
    if (!value) next.delete('org')
    else next.set('org', value)
    setSearchParams(next, { replace: true })
  }

  if (isLoading) return <Spinner className="py-20" />

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.orders.title')}</h2>
        <div className="flex flex-col gap-1 min-w-[200px]">
          <label className="text-[10px] uppercase tracking-widest text-brand-gray-light">
            {t('owner.orders.filterOrg')}
          </label>
          <select
            value={orgParam ?? ''}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="bg-brand-surface border border-brand-border text-brand-white text-sm px-3 py-2 rounded-sm"
          >
            <option value="">{t('owner.orders.filterAll')}</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
            <option value={UNASSIGNED}>{t('owner.dashboard.unassignedOrg')}</option>
          </select>
        </div>
      </div>
      {filterLabel ? (
        <p className="text-xs text-brand-gray-light">
          {t('owner.orders.filteredBy')}: <span className="text-brand-white">{filterLabel}</span>
        </p>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {COLS.map((col) => {
          const colOrders = byCol(col)
          return (
            <div key={col.titleKey}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-gray-light mb-4 pb-2 border-b border-brand-border">
                {t(col.titleKey)}
              </h3>
              <div className="space-y-3">
                {colOrders.map((order) => {
                  const late =
                    order.sla_target_at &&
                    order.status !== 'ready' &&
                    order.status !== 'cancelled' &&
                    new Date(order.sla_target_at).getTime() < Date.now()
                  return (
                    <Card key={order.id} padding="sm" className="space-y-2">
                      <div className="flex justify-between gap-2">
                        <p className="text-xs font-semibold uppercase text-brand-white line-clamp-2 min-w-0">
                          {order.product?.title ?? t('common.product')}
                        </p>
                        <Badge status={order.status} className="shrink-0" />
                      </div>
                      <p className="text-[11px] text-brand-gray">{order.client?.full_name}</p>
                      {order.organization_id ? (
                        <p className="text-[10px] text-brand-gray">
                          {orgNameById.get(order.organization_id) ?? order.organization_id.slice(0, 8)}
                        </p>
                      ) : (
                        <p className="text-[10px] text-brand-gray">{t('owner.dashboard.unassignedOrg')}</p>
                      )}
                      <p className="text-xs text-brand-gray-light">{formatPrice(order.total_amount)}</p>
                      {order.sla_target_at ? (
                        <p
                          className={
                            late || order.sla_breached_at
                              ? 'text-[10px] text-red-400'
                              : 'text-[10px] text-brand-gray'
                          }
                        >
                          {t('owner.orders.slaDue')}: {formatDate(order.sla_target_at)}
                          {late || order.sla_breached_at ? ` · ${t('owner.orders.slaLate')}` : ''}
                        </p>
                      ) : null}
                      <p className="text-[10px] text-brand-gray">{timeAgo(order.created_at)}</p>
                    </Card>
                  )
                })}
                {colOrders.length === 0 && (
                  <p className="text-center text-[11px] text-brand-gray py-6">{t('owner.orders.emptyCol')}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
