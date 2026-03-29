import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import { fetchFabrics } from '@/entities/operations/api/fabrics'
import {
  deleteProductFabricNorm,
  fetchActiveProductsCatalog,
  fetchProductFabricNormsForOrganization,
  insertProductFabricNormsBatch,
  type ProductFabricNormWithMeta,
} from '@/entities/operations/api/inventory'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import type { Fabric, Product } from '@/shared/types'

type DraftLine = { key: string; fabricId: string; meters: string }

/** Keys for React list rows; avoids `crypto.randomUUID` missing over HTTP / older engines. */
function draftLineKey(): string {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID()
  }
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

function newDraftLine(fabrics: Fabric[], usedFabricIds: Set<string>): DraftLine {
  const pick = fabrics.find((f) => !usedFabricIds.has(f.id)) ?? fabrics[0]
  return {
    key: draftLineKey(),
    fabricId: pick?.id ?? '',
    meters: '',
  }
}

export function ManagerNormsPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const orgId = user?.organization_id ?? null

  const [fabrics, setFabrics] = useState<Fabric[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [norms, setNorms] = useState<ProductFabricNormWithMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [normProductId, setNormProductId] = useState('')
  const [draftLines, setDraftLines] = useState<DraftLine[]>([])
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!orgId || !user) return
    setLoading(true)
    try {
      const [f, pr, n] = await Promise.all([
        fetchFabrics(orgId),
        fetchActiveProductsCatalog(),
        fetchProductFabricNormsForOrganization(orgId),
      ])
      setFabrics(f)
      setProducts(pr)
      setNorms(n)
      if (pr.length) setNormProductId((id) => id || pr[0].id)
    } catch {
      setFabrics([])
      setProducts([])
      setNorms([])
    } finally {
      setLoading(false)
    }
  }, [orgId, user])

  useEffect(() => {
    void load()
  }, [load])

  const existingFabricIdsForProduct = useMemo(() => {
    return new Set(norms.filter((n) => n.product_id === normProductId).map((n) => n.fabric_id))
  }, [norms, normProductId])

  const prevProductIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (fabrics.length === 0) {
      setDraftLines([])
      return
    }
    const prevPid = prevProductIdRef.current
    prevProductIdRef.current = normProductId
    setDraftLines((prev) => {
      if (prev.length === 0 || prevPid !== normProductId) {
        return [newDraftLine(fabrics, new Set())]
      }
      return prev.map((row) => ({
        ...row,
        fabricId: fabrics.some((f) => f.id === row.fabricId) ? row.fabricId : fabrics[0].id,
      }))
    })
  }, [fabrics, normProductId])

  const addDraftRow = () => {
    const used = new Set(draftLines.map((r) => r.fabricId).filter(Boolean))
    setDraftLines((rows) => [...rows, newDraftLine(fabrics, used)])
  }

  const removeDraftRow = (key: string) => {
    setDraftLines((rows) => (rows.length <= 1 ? rows : rows.filter((r) => r.key !== key)))
  }

  const updateDraftRow = (key: string, patch: Partial<Pick<DraftLine, 'fabricId' | 'meters'>>) => {
    setDraftLines((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  const saveNormsBatch = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!normProductId || fabrics.length === 0) return

    const seenFabric = new Set<string>()
    const payloads: { fabricId: string; plannedMeters: number }[] = []

    for (const row of draftLines) {
      if (!row.fabricId) continue
      const m = Number(row.meters)
      if (!Number.isFinite(m) || m <= 0) continue
      if (seenFabric.has(row.fabricId)) continue
      seenFabric.add(row.fabricId)
      if (existingFabricIdsForProduct.has(row.fabricId)) continue
      payloads.push({ fabricId: row.fabricId, plannedMeters: m })
    }

    if (payloads.length === 0) {
      setFormError(t('manager.materials.batchNothingToSave'))
      return
    }

    setSaving(true)
    try {
      await insertProductFabricNormsBatch(normProductId, payloads)
      const used = new Set(existingFabricIdsForProduct)
      for (const p of payloads) used.add(p.fabricId)
      setDraftLines([newDraftLine(fabrics, used)])
      void load()
    } catch (err) {
      console.error(err)
      setFormError(t('manager.materials.batchSaveError'))
    } finally {
      setSaving(false)
    }
  }

  const removeNorm = async (id: string) => {
    setSaving(true)
    try {
      await deleteProductFabricNorm(id)
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('manager.materials.noOrg')}</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-lg mx-auto space-y-8 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('manager.materials.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('manager.materials.subtitle')}</p>
      </div>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-brand-gold uppercase tracking-widest">
          {t('manager.materials.sectionNorms')}
        </h3>
        {fabrics.length === 0 || products.length === 0 ? (
          <p className="text-sm text-brand-gray">{t('manager.materials.needFabricsAndProducts')}</p>
        ) : (
          <Card padding="md" className="space-y-3">
            <p className="text-xs text-brand-gray-light leading-relaxed">{t('manager.materials.batchHint')}</p>
            <form onSubmit={saveNormsBatch} className="space-y-4">
              <div>
                <label className="text-[11px] uppercase text-brand-gray-light block mb-1">{t('warehouse.norms.product')}</label>
                <select
                  value={normProductId}
                  onChange={(e) => {
                    setNormProductId(e.target.value)
                    setFormError(null)
                  }}
                  className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-gold">
                  {t('manager.materials.materialsForProduct')}
                </p>
                {draftLines.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-col gap-2 border border-brand-border/60 rounded-sm p-3 bg-brand-black/20"
                  >
                    <div className="flex gap-2 items-end">
                      <div className="flex-1 min-w-0">
                        <label className="text-[10px] uppercase text-brand-gray-light block mb-1">
                          {t('warehouse.page.fabric')}
                        </label>
                        <select
                          value={row.fabricId}
                          onChange={(e) => updateDraftRow(row.key, { fabricId: e.target.value })}
                          className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-2 py-2 rounded-sm"
                        >
                          {fabrics.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                              {existingFabricIdsForProduct.has(f.id) ? ` (${t('manager.materials.alreadyLinked')})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      {draftLines.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="shrink-0 text-brand-gray"
                          onClick={() => removeDraftRow(row.key)}
                        >
                          {t('manager.materials.removeRow')}
                        </Button>
                      ) : null}
                    </div>
                    <Input
                      label={t('warehouse.norms.plannedMeters')}
                      value={row.meters}
                      onChange={(e) => updateDraftRow(row.key, { meters: e.target.value })}
                      inputMode="decimal"
                      className="[&_label]:text-[10px] [&_input]:py-2"
                    />
                  </div>
                ))}
              </div>

              <Button type="button" variant="ghost" size="sm" fullWidth onClick={addDraftRow} className="text-brand-gold">
                {t('manager.materials.addMaterialRow')}
              </Button>

              {formError ? <p className="text-xs text-red-400/90">{formError}</p> : null}

              <Button type="submit" fullWidth isLoading={saving}>
                {t('manager.materials.saveAllMaterials')}
              </Button>
            </form>
          </Card>
        )}

        <ul className="text-sm text-brand-gray-light space-y-2">
          {norms.map((n) => (
            <li key={n.id} className="flex justify-between items-center gap-2 border-b border-brand-border/60 pb-2">
              <span className="min-w-0 truncate">
                {n.product_title ?? n.product_id} · {n.fabric_name ?? n.fabric_id} — {n.planned_meters}m
              </span>
              <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={() => removeNorm(n.id)} disabled={saving}>
                {t('warehouse.norms.remove')}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
