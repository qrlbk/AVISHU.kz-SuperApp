import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchStaffActivityLogs } from '@/entities/operations/api/staffActivity'
import type { StaffActivityLog } from '@/shared/types'
import { Card, Spinner } from '@/shared/ui'
import { formatDateTime } from '@/shared/utils'

function actionI18nKey(actionKey: string): string {
  return `operations.activity.actions.${actionKey.replace(/\./g, '_')}`
}

function payloadPreview(payload: Record<string, unknown>): string {
  try {
    const s = JSON.stringify(payload)
    return s.length > 220 ? `${s.slice(0, 220)}…` : s
  } catch {
    return ''
  }
}

export function StaffActivityLogPage() {
  const { t } = useTranslation()
  const [rows, setRows] = useState<StaffActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await fetchStaffActivityLogs(400)
      setRows(list)
    } catch (e) {
      setError((e as Error).message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('operations.activity.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('operations.activity.subtitle')}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-brand-gold hover:underline"
        >
          {t('operations.activity.refresh')}
        </button>
      </div>

      {error ? (
        <p className="text-sm text-brand-danger">{error}</p>
      ) : null}

      <Card padding="none" className="overflow-x-auto border border-brand-border">
        <table className="w-full text-left text-sm min-w-[720px]">
          <thead>
            <tr className="border-b border-brand-border text-[10px] uppercase tracking-widest text-brand-gray">
              <th className="py-3 px-4 font-semibold whitespace-nowrap">{t('operations.activity.colTime')}</th>
              <th className="py-3 px-4 font-semibold">{t('operations.activity.colActor')}</th>
              <th className="py-3 px-4 font-semibold">{t('operations.activity.colAction')}</th>
              <th className="py-3 px-4 font-semibold">{t('operations.activity.colOrg')}</th>
              <th className="py-3 px-4 font-semibold">{t('operations.activity.colDetails')}</th>
            </tr>
          </thead>
          <tbody className="text-brand-gray-light">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 px-4 text-center text-brand-gray">
                  {t('operations.activity.empty')}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-b border-brand-border/50 align-top">
                  <td className="py-3 px-4 whitespace-nowrap tabular-nums text-xs">
                    {formatDateTime(r.created_at)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-brand-white text-sm">{r.actor?.full_name ?? '—'}</span>
                    <p className="text-[11px] text-brand-gray mt-0.5">{r.actor?.email}</p>
                    <p className="text-[10px] uppercase tracking-wider text-brand-gray-light mt-1">
                      {r.actor?.role ?? ''}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-brand-white text-sm">
                      {t(actionI18nKey(r.action_key), { defaultValue: r.action_key })}
                    </span>
                    {r.target_type ? (
                      <p className="text-[10px] text-brand-gray mt-1 font-mono">
                        {r.target_type}
                        {r.target_id ? ` · ${r.target_id.slice(0, 8)}…` : ''}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 text-sm">
                    {r.organization?.name ?? (r.organization_id ? r.organization_id.slice(0, 8) + '…' : '—')}
                  </td>
                  <td className="py-3 px-4">
                    <pre className="text-[10px] font-mono text-brand-gray-light whitespace-pre-wrap break-all max-w-md">
                      {payloadPreview(r.payload)}
                    </pre>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
