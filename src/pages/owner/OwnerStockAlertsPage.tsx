import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchStockAlertsForOwner } from '@/entities/operations/api/stockAlerts'
import { StockAlertCard } from '@/pages/operations/StockAlertCard'
import { Spinner } from '@/shared/ui'
import type { StockAlert } from '@/shared/types'

export function OwnerStockAlertsPage() {
  const { t } = useTranslation()
  const [rows, setRows] = useState<StockAlert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchStockAlertsForOwner()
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
  }, [])

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.alerts.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('owner.alerts.subtitle')}</p>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-brand-gray-light">{t('operations.stockAlerts.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.id}>
              <StockAlertCard alert={a} showOrganization />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
