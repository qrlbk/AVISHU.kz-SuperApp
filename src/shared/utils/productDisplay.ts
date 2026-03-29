import type { Product } from '@/shared/types'

const NEW_DAYS = 21

const ACCESSORY_KEYWORDS = /\b(bag|belt|scarf|wallet|jewelry|accessory|tie|pin)\b/i
const OUTERWEAR_KEYWORDS = /\b(coat|jacket|blazer|parka|trench)\b/i

export type CatalogFilter =
  | 'all'
  | 'new'
  | 'preorder'
  | 'in_stock'
  | 'accessories'
  | 'outerwear'

export function getProductImages(product: Product): string[] {
  const urls = product.gallery_urls?.filter(Boolean) ?? []
  if (urls.length > 0) return urls
  return product.image_url ? [product.image_url] : []
}

export function isProductNew(product: Product): boolean {
  const created = new Date(product.created_at).getTime()
  const cutoff = Date.now() - NEW_DAYS * 24 * 60 * 60 * 1000
  return created >= cutoff
}

export function matchesCatalogFilter(product: Product, filter: CatalogFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'new') return isProductNew(product)
  if (filter === 'preorder') return product.availability_type === 'preorder'
  if (filter === 'in_stock') return product.availability_type === 'in_stock'
  if (filter === 'accessories') return ACCESSORY_KEYWORDS.test(product.title)
  if (filter === 'outerwear') return OUTERWEAR_KEYWORDS.test(product.title)
  return true
}
