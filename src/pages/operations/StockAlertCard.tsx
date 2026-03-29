import { useTranslation } from 'react-i18next'
import { Card } from '@/shared/ui'
import type { StockAlert } from '@/shared/types'

type Props = {
  alert: StockAlert
  /** When set (e.g. owner network view), show org name line */
  showOrganization?: boolean
}

export function StockAlertCard({ alert: a, showOrganization }: Props) {
  const { t } = useTranslation()

  return (
    <Card padding="md" className="text-sm text-brand-gray-light space-y-1">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="text-brand-gold text-[11px] font-semibold uppercase tracking-widest">
          {a.alert_type === 'fabric'
            ? t('operations.stockAlerts.typeFabric')
            : t('operations.stockAlerts.typeProduct')}
        </span>
        <time className="text-[11px] text-brand-gray" dateTime={a.created_at}>
          {new Date(a.created_at).toLocaleString()}
        </time>
      </div>
      {showOrganization && (a.organization_name || a.organization_id) ? (
        <p className="text-[11px] text-brand-gray uppercase tracking-wide">
          {a.organization_name ?? a.organization_id}
        </p>
      ) : null}
      {a.alert_type === 'fabric' ? (
        <p className="text-brand-white">
          {a.fabric_name ?? a.fabric_id ?? '—'}{' '}
          <span className="text-brand-gray">
            ({t('operations.stockAlerts.balance')}: {a.balance_after_numeric} /{' '}
            {t('operations.stockAlerts.threshold')}: {a.threshold_numeric})
          </span>
        </p>
      ) : (
        <p className="text-brand-white">
          {a.product_title ?? a.product_id ?? '—'}
          {a.size_code ? ` · ${a.size_code}` : ''}{' '}
          <span className="text-brand-gray">
            ({t('operations.stockAlerts.balance')}: {a.balance_after_numeric} /{' '}
            {t('operations.stockAlerts.threshold')}: {a.threshold_numeric})
          </span>
        </p>
      )}
    </Card>
  )
}
