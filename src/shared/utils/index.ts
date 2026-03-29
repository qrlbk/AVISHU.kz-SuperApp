export * from './productDisplay'
export * from './ownerRevenue'

import i18n from '@/shared/i18n/config'
import { resolveIntlLocale } from '@/shared/i18n/intlLocale'

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat(resolveIntlLocale(i18n.language), {
    style: 'currency',
    currency: 'KZT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat(resolveIntlLocale(i18n.language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(resolveIntlLocale(i18n.language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function timeAgo(date: string): string {
  const locale = resolveIntlLocale(i18n.language)
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)
  if (seconds < 45) return i18n.t('time.justNow')

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return rtf.format(-minutes, 'minute')
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return rtf.format(-hours, 'hour')
  const days = Math.floor(hours / 24)
  if (days < 30) return rtf.format(-days, 'day')
  const months = Math.floor(days / 30)
  if (months < 12) return rtf.format(-months, 'month')
  const years = Math.floor(days / 365)
  return rtf.format(-years, 'year')
}
