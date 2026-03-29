import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  fetchOwnerProducts,
  insertOwnerProduct,
  updateOwnerProduct,
} from '@/entities/product/api/ownerProducts'
import type { AvailabilityType, Product } from '@/shared/types'
import { Button, Card, Input, Spinner } from '@/shared/ui'
import { formatPrice } from '@/shared/utils'

function parseSizeCodes(raw: string): string[] | null {
  const parts = raw
    .split(/[,;/|]/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.length ? [...new Set(parts)] : null
}

export function OwnerCatalogPage() {
  const { t } = useTranslation()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formPrice, setFormPrice] = useState('')
  const [formImage, setFormImage] = useState('')
  const [formAvail, setFormAvail] = useState<AvailabilityType>('in_stock')
  const [formActive, setFormActive] = useState(true)
  const [formSizes, setFormSizes] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchOwnerProducts()
      setProducts(list)
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const resetForm = () => {
    setFormTitle('')
    setFormDesc('')
    setFormPrice('')
    setFormImage('')
    setFormAvail('in_stock')
    setFormActive(true)
    setFormSizes('')
    setEditingId(null)
  }

  const startEdit = (p: Product) => {
    setEditingId(p.id)
    setFormTitle(p.title)
    setFormDesc(p.description)
    setFormPrice(String(p.price))
    setFormImage(p.image_url)
    setFormAvail(p.availability_type)
    setFormActive(p.is_active)
    setFormSizes(p.size_codes?.join(', ') ?? '')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const price = Number(formPrice)
      const size_codes = parseSizeCodes(formSizes)
      if (editingId) {
        await updateOwnerProduct(editingId, {
          title: formTitle,
          description: formDesc,
          price,
          image_url: formImage,
          availability_type: formAvail,
          is_active: formActive,
          size_codes,
        })
      } else {
        await insertOwnerProduct({
          title: formTitle,
          description: formDesc,
          price,
          image_url: formImage,
          availability_type: formAvail,
          is_active: formActive,
          size_codes,
        })
      }
      resetForm()
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (p: Product) => {
    setSaving(true)
    try {
      await updateOwnerProduct(p.id, { is_active: !p.is_active })
      void load()
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('owner.catalog.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('owner.catalog.subtitle')}</p>
      </div>

      <Card padding="md" className="space-y-4">
        <h3 className="text-sm font-semibold text-brand-gold">
          {editingId ? t('owner.catalog.editTitle') : t('owner.catalog.addTitle')}
        </h3>
        <form onSubmit={submit} className="space-y-3">
          <Input label={t('owner.catalog.titleField')} value={formTitle} onChange={(e) => setFormTitle(e.target.value)} required />
          <div>
            <label className="text-[11px] uppercase text-brand-gray-light block mb-1">
              {t('owner.catalog.description')}
            </label>
            <textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              rows={3}
              className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
              required
            />
          </div>
          <Input label={t('owner.catalog.price')} value={formPrice} onChange={(e) => setFormPrice(e.target.value)} required />
          <Input label={t('owner.catalog.imageUrl')} value={formImage} onChange={(e) => setFormImage(e.target.value)} required />
          <div>
            <label className="text-[11px] uppercase text-brand-gray-light block mb-1">
              {t('owner.catalog.sizesField')}
            </label>
            <input
              value={formSizes}
              onChange={(e) => setFormSizes(e.target.value)}
              placeholder="XS, S, M, L, XL"
              className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm placeholder:text-brand-gray"
            />
            <p className="text-[10px] text-brand-gray mt-1">{t('owner.catalog.sizesHint')}</p>
          </div>
          <div>
            <label className="text-[11px] uppercase text-brand-gray-light block mb-1">
              {t('owner.catalog.availability')}
            </label>
            <select
              value={formAvail}
              onChange={(e) => setFormAvail(e.target.value as AvailabilityType)}
              className="w-full bg-brand-surface border border-brand-border text-sm text-brand-white px-3 py-2 rounded-sm"
            >
              <option value="in_stock">{t('owner.catalog.inStock')}</option>
              <option value="preorder">{t('owner.catalog.preorder')}</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-brand-gray-light">
            <input type="checkbox" checked={formActive} onChange={(e) => setFormActive(e.target.checked)} />
            {t('owner.catalog.active')}
          </label>
          <div className="flex gap-2">
            <Button type="submit" isLoading={saving} className="flex-1">
              {t('owner.catalog.save')}
            </Button>
            {editingId ? (
              <Button type="button" variant="ghost" onClick={resetForm}>
                {t('owner.catalog.cancel')}
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <ul className="space-y-2">
        {products.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border/60 pb-3 text-sm"
          >
            <div className="min-w-0">
              <p className="text-brand-white font-medium truncate">{p.title}</p>
              <p className="text-brand-gray text-xs tabular-nums">
                {formatPrice(p.price)} · {p.availability_type}
                {p.size_codes?.length ? ` · ${p.size_codes.join('/')}` : ' · OS'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={p.is_active ? 'text-brand-gold text-xs' : 'text-brand-gray text-xs'}>
                {p.is_active ? t('owner.catalog.active') : t('owner.catalog.inactive')}
              </span>
              <Button type="button" variant="ghost" className="text-xs py-1" onClick={() => startEdit(p)}>
                {t('owner.catalog.edit')}
              </Button>
              <Button type="button" variant="ghost" className="text-xs py-1" onClick={() => toggleActive(p)} disabled={saving}>
                {p.is_active ? t('owner.catalog.deactivate') : t('owner.catalog.activate')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
