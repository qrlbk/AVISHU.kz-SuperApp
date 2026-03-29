import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import {
  fetchFabrics,
  fetchFabricStockLevels,
  fetchFabricStockMovements,
  insertFabric,
  insertFabricMovement,
  updateFabric,
  type FabricStockMovementRow,
} from '@/entities/operations/api/fabrics'
import {
  fetchActiveProductsCatalog,
  fetchProductStockLevels,
  fetchProductStockMovements,
  insertProductStockMovement,
} from '@/entities/operations/api/inventory'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import type { Fabric, FabricStockLevel, Product, ProductStockLevelRow, ProductStockMovement } from '@/shared/types'

export function WarehousePage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const orgId = user?.organization_id ?? null

  const [fabrics, setFabrics] = useState<Fabric[]>([])
  const [levels, setLevels] = useState<FabricStockLevel[]>([])
  const [fabricMoves, setFabricMoves] = useState<FabricStockMovementRow[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [productLevels, setProductLevels] = useState<ProductStockLevelRow[]>([])
  const [productMoves, setProductMoves] = useState<ProductStockMovement[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [fabricId, setFabricId] = useState('')
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('receipt')

  const [newFabricName, setNewFabricName] = useState('')
  const [newFabricColor, setNewFabricColor] = useState('')
  const [newFabricSku, setNewFabricSku] = useState('')
  const [editFabricId, setEditFabricId] = useState('')
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const [editSku, setEditSku] = useState('')

  const [gProductId, setGProductId] = useState('')
  const [gSizeCode, setGSizeCode] = useState('OS')
  const [gDelta, setGDelta] = useState('')
  const [gReason, setGReason] = useState('receipt')

  const balanceByFabric = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of levels) {
      m.set(l.fabric_id, Number(l.balance_meters))
    }
    return m
  }, [levels])

  const balanceByProduct = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of productLevels) {
      const k = l.product_id
      m.set(k, (m.get(k) ?? 0) + Number(l.balance_units))
    }
    return m
  }, [productLevels])

  const levelsByProductId = useMemo(() => {
    const m = new Map<string, ProductStockLevelRow[]>()
    for (const l of productLevels) {
      const arr = m.get(l.product_id) ?? []
      arr.push(l)
      m.set(l.product_id, arr)
    }
    return m
  }, [productLevels])

  const sizeOptionsForGarment = useMemo(() => {
    const p = products.find((x) => x.id === gProductId)
    if (p?.size_codes?.length) return p.size_codes
    return ['OS']
  }, [products, gProductId])

  const load = useCallback(async () => {
    if (!orgId || !user) return
    setLoading(true)
    try {
      const [f, lv, fm, pl, pm, pr] = await Promise.all([
        fetchFabrics(orgId),
        fetchFabricStockLevels(orgId),
        fetchFabricStockMovements(orgId),
        fetchProductStockLevels(orgId),
        fetchProductStockMovements(orgId),
        fetchActiveProductsCatalog(),
      ])
      setFabrics(f)
      setLevels(lv)
      setFabricMoves(fm)
      setProductLevels(pl)
      setProductMoves(pm)
      setProducts(pr)
      if (f.length) {
        setFabricId((id) => id || f[0].id)
      }
      if (pr.length) {
        setGProductId((id) => id || pr[0].id)
      }
    } catch {
      setFabrics([])
      setLevels([])
      setFabricMoves([])
      setProductLevels([])
      setProductMoves([])
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [orgId, user])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const p = products.find((x) => x.id === gProductId)
    const codes = p?.size_codes?.length ? p.size_codes : ['OS']
    setGSizeCode((prev) => (codes.includes(prev) ? prev : codes[0]))
  }, [gProductId, products])

  const startEditFabric = (fab: Fabric) => {
    setEditFabricId(fab.id)
    setEditName(fab.name)
    setEditColor(fab.color ?? '')
    setEditSku(fab.sku ?? '')
  }

  const saveNewFabric = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orgId || !newFabricName.trim()) return
    setSaving(true)
    try {
      await insertFabric({
        organizationId: orgId,
        name: newFabricName.trim(),
        color: newFabricColor.trim() || null,
        sku: newFabricSku.trim() || null,
      })
      setNewFabricName('')
      setNewFabricColor('')
      setNewFabricSku('')
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const saveFabricEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editFabricId) return
    setSaving(true)
    try {
      await updateFabric(editFabricId, {
        name: editName,
        color: editColor.trim() || null,
        sku: editSku.trim() || null,
      })
      setEditFabricId('')
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const saveMovement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !orgId || !fabricId) return
    const meters = Number(delta)
    if (!Number.isFinite(meters) || meters <= 0) return
    setSaving(true)
    try {
      await insertFabricMovement({
        organizationId: orgId,
        fabricId: fabricId,
        deltaMeters: meters,
        reason,
        recordedBy: user.id,
      })
      setDelta('')
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const saveGarmentMovement = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !orgId || !gProductId) return
    setSaving(true)
    try {
      await insertProductStockMovement({
        organizationId: orgId,
        productId: gProductId,
        deltaUnits: Number(gDelta),
        reason: gReason,
        recordedBy: user.id,
        sizeCode: gSizeCode,
      })
      setGDelta('')
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('warehouse.page.noOrg')}</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-lg mx-auto space-y-12 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('warehouse.page.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('warehouse.page.subtitle')}</p>
        <p className="text-xs text-brand-gray-light mt-2">{t('warehouse.page.fabricReceiptHint')}</p>
      </div>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-brand-gold uppercase tracking-widest">
          {t('warehouse.section.fabrics')}
        </h3>
        {fabrics.length === 0 ? (
          <p className="text-sm text-brand-gray">{t('warehouse.page.fabricsEmpty')}</p>
        ) : (
          <ul className="space-y-2 text-sm text-brand-gray-light">
            {fabrics.map((f) => (
              <li key={f.id} className="flex justify-between border-b border-brand-border/60 pb-2 gap-2">
                <span className="truncate">{f.name}</span>
                <span className="tabular-nums text-brand-white shrink-0">
                  {t('warehouse.page.balance')}: {balanceByFabric.get(f.id) ?? 0}
                </span>
              </li>
            ))}
          </ul>
        )}

        <Card padding="md" className="space-y-3">
          <h4 className="text-xs font-semibold text-brand-gold">{t('warehouse.fabric.newTitle')}</h4>
          <form onSubmit={saveNewFabric} className="space-y-2">
            <Input label={t('warehouse.fabric.name')} value={newFabricName} onChange={(e) => setNewFabricName(e.target.value)} required />
            <Input label={t('warehouse.fabric.color')} value={newFabricColor} onChange={(e) => setNewFabricColor(e.target.value)} />
            <Input label={t('warehouse.fabric.sku')} value={newFabricSku} onChange={(e) => setNewFabricSku(e.target.value)} />
            <Button type="submit" fullWidth isLoading={saving}>
              {t('warehouse.fabric.create')}
            </Button>
          </form>
        </Card>

        {fabrics.length > 0 ? (
          <Card padding="md" className="space-y-3">
            <h4 className="text-xs font-semibold text-brand-gold">{t('warehouse.fabric.editTitle')}</h4>
            <form onSubmit={saveFabricEdit} className="space-y-2">
              <div>
                <label className="text-[11px] uppercase text-brand-gray-light block mb-1">{t('warehouse.page.fabric')}</label>
                <select
                  value={editFabricId}
                  onChange={(e) => {
                    const id = e.target.value
                    setEditFabricId(id)
                    const fab = fabrics.find((x) => x.id === id)
                    if (fab) startEditFabric(fab)
                  }}
                  className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
                >
                  <option value="">{t('warehouse.fabric.pick')}</option>
                  {fabrics.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              {editFabricId ? (
                <>
                  <Input label={t('warehouse.fabric.name')} value={editName} onChange={(e) => setEditName(e.target.value)} required />
                  <Input label={t('warehouse.fabric.color')} value={editColor} onChange={(e) => setEditColor(e.target.value)} />
                  <Input label={t('warehouse.fabric.sku')} value={editSku} onChange={(e) => setEditSku(e.target.value)} />
                  <Button type="submit" fullWidth isLoading={saving}>
                    {t('warehouse.fabric.save')}
                  </Button>
                </>
              ) : null}
            </form>
          </Card>
        ) : null}

        <Card padding="md" className="space-y-4">
          <h3 className="text-sm font-semibold text-brand-gold">{t('warehouse.page.receiptTitle')}</h3>
          <p className="text-xs text-brand-gray-light">{t('warehouse.page.receiptOnlyPositive')}</p>
          <form onSubmit={saveMovement} className="space-y-3">
            <div>
              <label className="text-[11px] uppercase text-brand-gray-light block mb-1">{t('warehouse.page.fabric')}</label>
              <select
                value={fabricId}
                onChange={(e) => setFabricId(e.target.value)}
                className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
              >
                {fabrics.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label={t('warehouse.page.receiptMeters')}
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              required
              inputMode="decimal"
            />
            <Input label={t('warehouse.page.reason')} value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" fullWidth isLoading={saving} className="whitespace-normal text-center">
              {t('warehouse.page.save')}
            </Button>
          </form>
        </Card>

        <Card padding="md" className="space-y-2">
          <h4 className="text-xs font-semibold text-brand-gold">{t('warehouse.history.fabricTitle')}</h4>
          <ul className="text-xs text-brand-gray-light space-y-1 max-h-40 overflow-y-auto">
            {fabricMoves.map((m) => (
              <li key={m.id} className="flex justify-between gap-2 border-b border-brand-border/40 pb-1">
                <span className="truncate">{m.reason}</span>
                <span className="tabular-nums shrink-0">{m.delta_meters}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-brand-gold uppercase tracking-widest">
          {t('warehouse.section.garments')}
        </h3>
        {products.length === 0 ? (
          <p className="text-sm text-brand-gray">{t('warehouse.garments.empty')}</p>
        ) : (
          <ul className="space-y-2 text-sm text-brand-gray-light">
            {products.map((p) => {
              const bySize = levelsByProductId.get(p.id) ?? []
              return (
                <li key={p.id} className="border-b border-brand-border/60 pb-2 space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-brand-gray-light">{p.title}</span>
                    <span className="tabular-nums text-brand-white shrink-0">
                      Σ {balanceByProduct.get(p.id) ?? 0}
                    </span>
                  </div>
                  {bySize.length > 0 ? (
                    <ul className="text-[10px] text-brand-gray tabular-nums pl-1 space-y-0.5">
                      {bySize.map((row) => (
                        <li key={row.size_code}>
                          {row.size_code}: {row.balance_units}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}

        {products.length > 0 ? (
          <Card padding="md" className="space-y-4">
            <h4 className="text-xs font-semibold text-brand-gold">{t('warehouse.garments.movementTitle')}</h4>
            <form onSubmit={saveGarmentMovement} className="space-y-3">
              <div>
                <label className="text-[11px] uppercase text-brand-gray-light block mb-1">{t('warehouse.garments.product')}</label>
                <select
                  value={gProductId}
                  onChange={(e) => setGProductId(e.target.value)}
                  className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase text-brand-gray-light block mb-1">
                  {t('warehouse.garments.size')}
                </label>
                <select
                  value={gSizeCode}
                  onChange={(e) => setGSizeCode(e.target.value)}
                  className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
                >
                  {sizeOptionsForGarment.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
              <Input label={t('warehouse.garments.deltaUnits')} value={gDelta} onChange={(e) => setGDelta(e.target.value)} required />
              <Input label={t('warehouse.page.reason')} value={gReason} onChange={(e) => setGReason(e.target.value)} />
              <Button type="submit" fullWidth isLoading={saving}>
                {t('warehouse.page.save')}
              </Button>
            </form>
          </Card>
        ) : null}

        <Card padding="md" className="space-y-2">
          <h4 className="text-xs font-semibold text-brand-gold">{t('warehouse.history.garmentTitle')}</h4>
          <ul className="text-xs text-brand-gray-light space-y-1 max-h-40 overflow-y-auto">
            {productMoves.map((m) => (
              <li key={m.id} className="flex justify-between gap-2 border-b border-brand-border/40 pb-1">
                <span className="truncate">
                  [{m.size_code ?? 'OS'}] {m.reason}
                </span>
                <span className="tabular-nums shrink-0">{m.delta_units}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  )
}
