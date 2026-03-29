import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { fetchStockAlerts } from '@/entities/operations/api/stockAlerts'
import { StockAlertCard } from '@/pages/operations/StockAlertCard'
import { Spinner } from '@/shared/ui'
import type { StockAlert } from '@/shared/types'

export function StockAlertsPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const orgId = user?.organization_id ?? null
  const [rows, setRows] = useState<StockAlert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!orgId) {
      setRows([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    void fetchStockAlerts(orgId)
      .then((list) => {
        if (!cancelled) setRows(list)
      })
      .catch(() => {
        if (!cancelled) setRows([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [orgId])

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('operations.stockAlerts.noOrg')}</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('operations.stockAlerts.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('operations.stockAlerts.subtitle')}</p>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-brand-gray-light">{t('operations.stockAlerts.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id}>
              <StockAlertCard alert={a} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
