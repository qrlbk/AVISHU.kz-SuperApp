import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/app/store/auth'
import { useOrdersStore } from '@/app/store/orders'
import {
  fetchAssignmentsForOrganization,
  fetchStaffCapacity,
} from '@/entities/operations/api/assignments'
import { Card, Spinner } from '@/shared/ui'

const DEFAULT_NORM_MIN = 480

export function ManagerDashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { orders, isLoading, loadOrders, startRealtimeSubscription, stopRealtimeSubscription } =
    useOrdersStore()
  const [assignCount, setAssignCount] = useState(0)
  const [capRows, setCapRows] = useState<{ daily_capacity_minutes: number }[]>([])

  const orgId = user?.organization_id ?? null

  useEffect(() => {
    if (!user || !orgId) return
    void loadOrders('manager', { userId: user.id, organizationId: orgId })
    startRealtimeSubscription('manager', { userId: user.id, organizationId: orgId })
    return () => stopRealtimeSubscription()
  }, [user, orgId, loadOrders, startRealtimeSubscription, stopRealtimeSubscription])

  useEffect(() => {
    if (!orgId) return
    void (async () => {
      try {
        const [a, c] = await Promise.all([
          fetchAssignmentsForOrganization(orgId),
          fetchStaffCapacity(orgId),
        ])
        setAssignCount(a.length)
        setCapRows(c)
      } catch {
        setAssignCount(0)
        setCapRows([])
      }
    })()
  }, [orgId])

  const capacitySum = useMemo(
    () =>
      capRows.reduce((s, r) => {
        const v = r.daily_capacity_minutes
        return s + (typeof v === 'number' ? v : 0)
      }, 0),
    [capRows]
  )

  const loadEstimate = useMemo(() => {
    const n = orders.filter((o) => o.status === 'in_production').length
    return n * DEFAULT_NORM_MIN
  }, [orders])

  const over80 = capacitySum > 0 && loadEstimate >= capacitySum * 0.8

  if (!orgId) {
    return <p className="text-sm text-brand-gray">No organization assigned.</p>
  }

  if (isLoading && orders.length === 0) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('manager.dashboard.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('manager.dashboard.subtitle')}</p>
      </div>

      <Card padding="md" className={over80 ? 'border-amber-500/40' : ''}>
        <h3 className="text-sm font-semibold text-brand-white">{t('manager.dashboard.workload')}</h3>
        <p className="text-xs text-brand-gray mt-2 leading-relaxed">{t('manager.dashboard.workloadHint')}</p>
        <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
          <div>
            <p className="text-[11px] uppercase text-brand-gray-light">{t('manager.dashboard.capacitySum')}</p>
            <p className="text-xl font-display text-brand-white tabular-nums">{capacitySum || '—'}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-brand-gray-light">{t('manager.dashboard.loadEstimate')}</p>
            <p className="text-xl font-display text-brand-gold tabular-nums">{loadEstimate}</p>
          </div>
        </div>
        {over80 ? (
          <p className="text-xs text-amber-400 mt-3">≥ 80% of combined daily capacity (estimate).</p>
        ) : null}
      </Card>

      <Card padding="md">
        <p className="text-[11px] uppercase text-brand-gray-light">{t('manager.dashboard.assignments')}</p>
        <p className="text-2xl font-display text-brand-white mt-1 tabular-nums">{assignCount}</p>
      </Card>

      <Link
        to="/manager/staff"
        className="inline-block text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline"
      >
        {t('manager.dashboard.staffLink')} →
      </Link>
    </div>
  )
}
