import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MapPin, CreditCard } from 'lucide-react'
import type { Product } from '@/shared/types'
import { formatPrice } from '@/shared/utils'
import { Button } from './Button'
import { Drawer } from './Drawer'
import { Input } from './Input'
import { hapticLight } from '@/shared/lib/haptics'

interface CheckoutDrawerProps {
  isOpen: boolean
  onClose: () => void
  product: Product
  size: string
  color: string
  onConfirm: () => Promise<boolean>
  isSubmitting: boolean
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  product,
  size,
  color,
  onConfirm,
  isSubmitting,
}: CheckoutDrawerProps) {
  const { t } = useTranslation()
  const [payment, setPayment] = useState<'card' | 'transfer'>('card')

  const PAYMENT_OPTIONS = [
    { id: 'card' as const, label: t('client.checkout.payCard') },
    { id: 'transfer' as const, label: t('client.checkout.payTransfer') },
  ]

  const handleConfirm = async () => {
    hapticLight()
    await onConfirm()
  }

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title={t('client.checkout.title')}>
      <div className="space-y-8">
        <div className="flex gap-4">
          <div className="w-20 aspect-[3/4] overflow-hidden border border-brand-border shrink-0 bg-brand-surface">
            <img
              src={product.image_url}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-white line-clamp-2">
              {product.title}
            </p>
            <p className="text-sm text-brand-gray-light">{formatPrice(product.price)}</p>
            <p className="text-[11px] text-brand-gray uppercase tracking-widest">
              {size} · {color}
            </p>
          </div>
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-brand-gold">
            <MapPin className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.25em]">
              {t('client.checkout.delivery')}
            </h3>
          </div>
          <p className="text-xs text-brand-gray leading-relaxed">{t('client.checkout.deliveryHint')}</p>
          <Input readOnly label={t('client.checkout.city')} defaultValue={t('client.checkout.cityDemo')} />
          <Input readOnly label={t('client.checkout.address')} defaultValue={t('client.checkout.addressDemo')} />
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 text-brand-gold">
            <CreditCard className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.25em]">
              {t('client.checkout.payment')}
            </h3>
          </div>
          <div className="space-y-2" role="radiogroup" aria-label={t('client.checkout.paymentAria')}>
            {PAYMENT_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className="flex items-center gap-3 cursor-pointer border border-brand-border px-4 py-3 has-[:checked]:border-brand-gold/60 has-[:checked]:bg-brand-surface transition-colors"
              >
                <input
                  type="radio"
                  name="payment"
                  value={opt.id}
                  checked={payment === opt.id}
                  onChange={() => setPayment(opt.id)}
                  className="accent-brand-gold w-4 h-4 shrink-0"
                />
                <span className="text-sm text-brand-white leading-snug">{opt.label}</span>
              </label>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between pt-2 border-t border-brand-border gap-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand-gray-light shrink-0">
            {t('client.checkout.total')}
          </span>
          <span className="text-lg font-display text-brand-white tabular-nums">
            {formatPrice(product.price)}
          </span>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <Button
            fullWidth
            size="lg"
            isLoading={isSubmitting}
            onClick={handleConfirm}
            className="whitespace-normal text-center leading-tight"
          >
            {t('client.checkout.confirm')}
          </Button>
          <Button variant="ghost" fullWidth type="button" onClick={onClose} className="whitespace-normal text-center">
            {t('client.checkout.continueShopping')}
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
