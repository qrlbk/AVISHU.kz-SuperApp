import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useProductsStore } from '@/app/store/products'
import { useOrdersStore } from '@/app/store/orders'
import { useAuthStore } from '@/app/store/auth'
import {
  Accordion,
  AccordionItem,
  Button,
  CheckoutDrawer,
  Spinner,
} from '@/shared/ui'
import { cn, formatPrice, getProductImages } from '@/shared/utils'
import {
  DEFAULT_FRANCHISEE_ID,
  DEFAULT_ORGANIZATION_ID,
  DEFAULT_PRODUCTION_UNIT_ID,
} from '@/shared/constants'
import { fetchCheckoutRouting } from '@/entities/product/api/checkoutRouting'
import { hapticLight, hapticSuccess } from '@/shared/lib/haptics'
import { fetchStorefrontProductStockBySizes } from '@/entities/product/api/products'
import type { Product } from '@/shared/types'

const COLOR_IDS = ['ivory', 'charcoal', 'camel', 'black'] as const

function sizeCodesForProduct(product: Product): string[] {
  if (product.size_codes?.length) return product.size_codes
  return ['OS']
}

export function ProductPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { selectedProduct, isLoading, selectProduct, clearSelection } = useProductsStore()
  const { createOrder } = useOrdersStore()
  const { user } = useAuthStore()
  const [isOrdering, setIsOrdering] = useState(false)
  const [ordered, setOrdered] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [imageIndex, setImageIndex] = useState(0)
  const [size, setSize] = useState<string>('OS')
  const [colorId, setColorId] = useState<(typeof COLOR_IDS)[number]>('ivory')
  const [sizeBalances, setSizeBalances] = useState<Record<string, number>>({})
  const touchStartX = useRef<number | null>(null)

  const organizationId = user?.organization_id ?? DEFAULT_ORGANIZATION_ID
  const [checkoutRouting, setCheckoutRouting] = useState<{
    franchiseeId: string
    productionUnitId: string
  } | null>(null)

  const colorLabel = t(`client.product.colors.${colorId}`)

  useEffect(() => {
    if (id) void selectProduct(id, organizationId)
    return () => clearSelection()
  }, [id, organizationId, selectProduct, clearSelection])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const r = await fetchCheckoutRouting(organizationId)
        if (cancelled) return
        setCheckoutRouting({
          franchiseeId: r.franchiseeId ?? DEFAULT_FRANCHISEE_ID,
          productionUnitId: r.productionUnitId ?? DEFAULT_PRODUCTION_UNIT_ID,
        })
      } catch {
        if (!cancelled) {
          setCheckoutRouting({
            franchiseeId: DEFAULT_FRANCHISEE_ID,
            productionUnitId: DEFAULT_PRODUCTION_UNIT_ID,
          })
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [organizationId])

  useEffect(() => {
    setImageIndex(0)
  }, [selectedProduct?.id])

  const catalogSizes = selectedProduct ? sizeCodesForProduct(selectedProduct) : []
  const isOneSizeBucket = catalogSizes.length === 1 && catalogSizes[0] === 'OS'

  useEffect(() => {
    if (!selectedProduct) return
    const codes = sizeCodesForProduct(selectedProduct)
    setSize(codes[0] ?? 'OS')
  }, [selectedProduct])

  const productIdForStock = selectedProduct?.id

  useEffect(() => {
    if (!productIdForStock) return
    let cancelled = false
    void (async () => {
      try {
        const rows = await fetchStorefrontProductStockBySizes(productIdForStock, organizationId)
        if (cancelled) return
        const m: Record<string, number> = {}
        for (const r of rows) {
          m[r.size_code] = r.balance_units
        }
        setSizeBalances(m)
      } catch {
        if (!cancelled) setSizeBalances({})
      }
    })()
    return () => {
      cancelled = true
    }
  }, [productIdForStock, organizationId])

  useEffect(() => {
    if (!selectedProduct || selectedProduct.availability_type === 'preorder') return
    const codes = sizeCodesForProduct(selectedProduct)
    if ((sizeBalances[size] ?? 0) > 0) return
    const next = codes.find((c) => (sizeBalances[c] ?? 0) > 0)
    if (next) setSize(next)
  }, [selectedProduct, sizeBalances, size])

  const images = selectedProduct ? getProductImages(selectedProduct) : []
  const canCarousel = images.length > 1

  const goPrev = useCallback(() => {
    if (!canCarousel) return
    setImageIndex((i) => (i - 1 + images.length) % images.length)
  }, [canCarousel, images.length])

  const goNext = useCallback(() => {
    if (!canCarousel) return
    setImageIndex((i) => (i + 1) % images.length)
  }, [canCarousel, images.length])

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null || !canCarousel) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) < 48) return
    if (dx > 0) goPrev()
    else goNext()
  }

  const sizeSelectable = (code: string) => {
    if (!selectedProduct) return false
    if (selectedProduct.availability_type === 'preorder') return true
    return (sizeBalances[code] ?? 0) > 0
  }

  const canPlaceOrder =
    selectedProduct &&
    (selectedProduct.availability_type === 'preorder' || sizeSelectable(size))

  const handleOpenCheckout = () => {
    if (!canPlaceOrder) return
    hapticLight()
    setCheckoutOpen(true)
  }

  const handleConfirmOrder = async (): Promise<boolean> => {
    if (!user || !selectedProduct || !canPlaceOrder) return false
    setIsOrdering(true)
    try {
      const franchiseeId = checkoutRouting?.franchiseeId ?? DEFAULT_FRANCHISEE_ID
      const productionUnitId = checkoutRouting?.productionUnitId ?? DEFAULT_PRODUCTION_UNIT_ID
      await createOrder({
        clientId: user.id,
        productId: selectedProduct.id,
        franchiseeId,
        productionUnitId,
        orderType: selectedProduct.availability_type === 'preorder' ? 'preorder' : 'in_stock',
        totalAmount: selectedProduct.price,
        organizationId,
        sizeCode: size,
      })
      setCheckoutOpen(false)
      setOrdered(true)
      hapticSuccess()
      return true
    } catch (err) {
      console.error('Order failed:', err)
      return false
    } finally {
      setIsOrdering(false)
    }
  }

  if (isLoading) {
    return <Spinner className="py-32" />
  }

  if (!selectedProduct) {
    return (
      <div className="px-4 py-24 text-center space-y-4 max-w-md mx-auto">
        <p className="text-sm text-brand-gray">{t('client.product.notFound')}</p>
        <Button type="button" variant="outlineGold" onClick={() => navigate('/client')}>
          {t('client.product.backToShop')}
        </Button>
      </div>
    )
  }

  const currentSrc = images[imageIndex] ?? selectedProduct.image_url
  const sizeLineLabel = isOneSizeBucket ? t('client.product.oneSize') : size
  const showSizePicker = !isOneSizeBucket

  return (
    <div className="pb-32">
      <div
        key={selectedProduct.id}
        className="relative aspect-[3/4] max-h-[70vh] overflow-hidden bg-brand-surface"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <img
          src={currentSrc}
          alt={`${selectedProduct.title} — ${t('client.product.viewN', { n: imageIndex + 1 })}`}
          className="w-full h-full object-cover motion-safe:animate-image-reveal select-none"
          draggable={false}
        />
        {canCarousel && (
          <>
            <button
              type="button"
              aria-label={t('client.product.prevImage')}
              onClick={goPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-brand-black/55 text-brand-white border border-brand-border hover:border-brand-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              aria-label={t('client.product.nextImage')}
              onClick={goNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-brand-black/55 text-brand-white border border-brand-border hover:border-brand-gold/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>

      <div className="px-6 py-8 space-y-8 motion-safe:animate-slide-up">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gold mb-2">
            {selectedProduct.availability_type === 'preorder'
              ? t('client.product.preorder')
              : t('client.product.inStock')}
          </p>
          <h2 className="text-2xl font-display font-light text-brand-white">
            {selectedProduct.title}
          </h2>
          <p className="mt-2 text-lg text-brand-gray-light">{formatPrice(selectedProduct.price)}</p>
        </div>

        {showSizePicker ? (
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gray-light">
              {t('client.product.size')}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('client.product.sizeGroup')}>
              {catalogSizes.map((s) => {
                const ok = sizeSelectable(s)
                const qty = sizeBalances[s] ?? 0
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={!ok}
                    onClick={() => {
                      if (!ok) return
                      hapticLight()
                      setSize(s)
                    }}
                    title={
                      selectedProduct.availability_type === 'in_stock'
                        ? t('client.product.sizeStockHint', { count: qty })
                        : undefined
                    }
                    className={cn(
                      'min-w-[44px] min-h-11 px-3 text-xs font-semibold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40',
                      !ok && 'opacity-40 cursor-not-allowed border-brand-border text-brand-gray',
                      ok && size === s
                        ? 'border-brand-gold text-brand-gold bg-brand-gold/10'
                        : ok &&
                            'border-brand-border text-brand-gray-light hover:text-brand-white hover:border-brand-gray'
                    )}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-brand-gray uppercase tracking-widest">{t('client.product.oneSize')}</p>
        )}

        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-gray-light">
            {t('client.product.color')}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('client.product.colorGroup')}>
            {COLOR_IDS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  hapticLight()
                  setColorId(c)
                }}
                className={cn(
                  'min-w-[44px] min-h-11 px-3 text-xs font-semibold uppercase tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40',
                  colorId === c
                    ? 'border-brand-gold text-brand-gold bg-brand-gold/10'
                    : 'border-brand-border text-brand-gray-light hover:text-brand-white hover:border-brand-gray'
                )}
              >
                {t(`client.product.colors.${c}`)}
              </button>
            ))}
          </div>
        </div>

        {selectedProduct.description ? (
          <Accordion>
            <AccordionItem id="product-details" title={t('client.product.details')} defaultOpen>
              <p className="text-sm text-brand-gray-light leading-relaxed whitespace-pre-wrap">
                {selectedProduct.description}
              </p>
            </AccordionItem>
            <AccordionItem id="product-materials" title={t('client.product.materials')}>
              {t('client.product.materialsBody')}
            </AccordionItem>
            <AccordionItem id="product-shipping" title={t('client.product.shipping')}>
              {t('client.product.shippingBody')}
            </AccordionItem>
          </Accordion>
        ) : (
          <Accordion>
            <AccordionItem id="product-materials" title={t('client.product.materials')}>
              {t('client.product.materialsBodyShort')}
            </AccordionItem>
            <AccordionItem id="product-shipping" title={t('client.product.shipping')}>
              {t('client.product.shippingBodyShort')}
            </AccordionItem>
          </Accordion>
        )}
      </div>

      <CheckoutDrawer
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        product={selectedProduct}
        size={sizeLineLabel}
        color={colorLabel}
        onConfirm={handleConfirmOrder}
        isSubmitting={isOrdering}
      />

      <div
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-brand-border bg-brand-black/95 backdrop-blur-sm px-6 py-4 motion-safe:animate-cta-slide-up motion-reduce:opacity-100"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        {ordered ? (
          <div className="flex items-center gap-4">
            <p className="text-sm text-brand-success font-semibold uppercase tracking-widest flex-1 min-w-0 leading-tight">
              {t('client.product.orderPlaced')}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/client/orders', { viewTransition: true })}
              className="shrink-0 whitespace-normal text-center"
            >
              {t('client.product.myOrders')}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-brand-white truncate">{selectedProduct.title}</p>
              <p className="text-xs text-brand-gray-light">
                {formatPrice(selectedProduct.price)} · {sizeLineLabel} · {colorLabel}
              </p>
            </div>
            <Button
              size="md"
              onClick={handleOpenCheckout}
              disabled={!canPlaceOrder}
              className="shrink-0 whitespace-normal text-center"
            >
              {selectedProduct.availability_type === 'preorder'
                ? t('client.product.preorder')
                : t('client.product.buyNow')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
