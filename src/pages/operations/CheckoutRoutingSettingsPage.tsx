import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import {
  fetchCheckoutDefaults,
  fetchFranchiseeOptions,
  fetchProductionUnitOptions,
  saveCheckoutDefaults,
  type FranchiseeOption,
  type ProductionUnitOption,
} from '@/entities/operations/api/checkoutDefaults'
import { Button, Card, Spinner } from '@/shared/ui'

export function CheckoutRoutingSettingsPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const orgId = user?.organization_id ?? null

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [franchisees, setFranchisees] = useState<FranchiseeOption[]>([])
  const [units, setUnits] = useState<ProductionUnitOption[]>([])
  const [franchiseeId, setFranchiseeId] = useState<string>('')
  const [unitId, setUnitId] = useState<string>('')

  useEffect(() => {
    if (!orgId) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    void Promise.all([
      fetchCheckoutDefaults(orgId),
      fetchFranchiseeOptions(orgId),
      fetchProductionUnitOptions(orgId),
    ])
      .then(([defaults, f, u]) => {
        if (cancelled) return
        setFranchisees(f)
        setUnits(u)
        setFranchiseeId(defaults?.default_checkout_franchisee_id ?? '')
        setUnitId(defaults?.default_checkout_production_unit_id ?? '')
      })
      .catch(() => {
        if (!cancelled) {
          setFranchisees([])
          setUnits([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [orgId])

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('operations.checkoutRouting.noOrg')}</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    const res = await saveCheckoutDefaults({
      franchiseeId: franchiseeId || null,
      productionUnitId: unitId || null,
    })
    setSaving(false)
    if (res.ok) {
      setMessage(t('operations.checkoutRouting.saved'))
    } else {
      setMessage(res.error ?? t('operations.checkoutRouting.error'))
    }
  }

  const onClear = async () => {
    setFranchiseeId('')
    setUnitId('')
    setSaving(true)
    setMessage(null)
    const res = await saveCheckoutDefaults({ franchiseeId: null, productionUnitId: null })
    setSaving(false)
    if (res.ok) {
      setMessage(t('operations.checkoutRouting.cleared'))
    } else {
      setMessage(res.error ?? t('operations.checkoutRouting.error'))
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-8 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('operations.checkoutRouting.title')}</h2>
        <p className="text-sm text-brand-gray mt-2 leading-relaxed">{t('operations.checkoutRouting.subtitle')}</p>
      </div>

      <Card padding="md" className="space-y-4">
        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-brand-gray-light mb-2">
              {t('operations.checkoutRouting.defaultFranchisee')}
            </label>
            <select
              value={franchiseeId}
              onChange={(e) => setFranchiseeId(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border text-brand-white text-sm px-3 py-2 rounded-sm"
            >
              <option value="">{t('operations.checkoutRouting.autoBalance')}</option>
              {franchisees.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name} ({f.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-brand-gray-light mb-2">
              {t('operations.checkoutRouting.defaultProductionUnit')}
            </label>
            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border text-brand-white text-sm px-3 py-2 rounded-sm"
            >
              <option value="">{t('operations.checkoutRouting.autoBalance')}</option>
              {units.map((u) => (
                <option key={u.unit_id} value={u.unit_id}>
                  {u.display}
                </option>
              ))}
            </select>
          </div>
          {message ? <p className="text-xs text-brand-gray-light">{message}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={saving}>
              {t('operations.checkoutRouting.save')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => void onClear()} disabled={saving}>
              {t('operations.checkoutRouting.clearDefaults')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
