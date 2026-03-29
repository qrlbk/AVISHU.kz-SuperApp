import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/app/store/auth'
import {
  fetchActiveProductsCatalog,
  fetchListingsByOrganization,
  upsertOrganizationListing,
} from '@/entities/operations/api/inventory'
import type { OrganizationProductListing, Product } from '@/shared/types'
import { Button, Card, Spinner } from '@/shared/ui'

export function ManagerAssortmentPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const orgId = user?.organization_id ?? null

  const [products, setProducts] = useState<Product[]>([])
  const [listings, setListings] = useState<OrganizationProductListing[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!orgId) return
    setLoading(true)
    try {
      const [p, l] = await Promise.all([
        fetchActiveProductsCatalog(),
        fetchListingsByOrganization(orgId),
      ])
      setProducts(p)
      setListings(l)
    } catch {
      setProducts([])
      setListings([])
    } finally {
      setLoading(false)
    }
  }, [orgId])

  useEffect(() => {
    void load()
  }, [load])

  const listingMap = useMemo(() => new Map(listings.map((l) => [l.product_id, l])), [listings])

  const persist = async (
    productId: string,
    next: { isPublished: boolean; allowPreorder: boolean }
  ) => {
    if (!orgId) return
    setSavingId(productId)
    try {
      await upsertOrganizationListing({
        organizationId: orgId,
        productId,
        isPublished: next.isPublished,
        allowPreorder: next.allowPreorder,
      })
      await load()
    } catch (err) {
      console.error(err)
    } finally {
      setSavingId(null)
    }
  }

  const togglePublished = (p: Product) => {
    const cur = listingMap.get(p.id)
    const isPublished = cur?.is_published ?? false
    const allowPreorder = cur?.allow_preorder ?? true
    void persist(p.id, { isPublished: !isPublished, allowPreorder })
  }

  const togglePreorder = (p: Product) => {
    const cur = listingMap.get(p.id)
    const isPublished = cur?.is_published ?? false
    const allowPreorder = cur?.allow_preorder ?? true
    void persist(p.id, { isPublished, allowPreorder: !allowPreorder })
  }

  if (!orgId) {
    return <p className="text-sm text-brand-gray">{t('manager.assortment.noOrg')}</p>
  }

  if (loading) {
    return <Spinner className="py-20" />
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 stagger-fade-in-up">
      <div>
        <h2 className="text-2xl font-display font-light text-brand-white">{t('manager.assortment.title')}</h2>
        <p className="text-sm text-brand-gray mt-1">{t('manager.assortment.subtitle')}</p>
      </div>

      <Card padding="md" className="text-xs text-brand-gray space-y-2">
        <p>{t('manager.assortment.hintPublished')}</p>
        <p>{t('manager.assortment.hintPreorder')}</p>
      </Card>

      <ul className="space-y-2">
        {products.map((p) => {
          const l = listingMap.get(p.id)
          const published = l?.is_published ?? false
          const preorder = l?.allow_preorder ?? true
          const busy = savingId === p.id
          return (
            <li
              key={p.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-brand-border/60 pb-3"
            >
              <div className="min-w-0">
                <p className="text-sm text-brand-white font-medium truncate">{p.title}</p>
                <p className="text-[11px] text-brand-gray uppercase">{p.availability_type}</p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant={published ? 'outlineGold' : 'secondary'}
                  isLoading={busy}
                  onClick={() => togglePublished(p)}
                >
                  {published ? t('manager.assortment.publishedOn') : t('manager.assortment.publishedOff')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={preorder ? 'outlineGold' : 'secondary'}
                  isLoading={busy}
                  onClick={() => togglePreorder(p)}
                >
                  {preorder ? t('manager.assortment.preorderOn') : t('manager.assortment.preorderOff')}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
