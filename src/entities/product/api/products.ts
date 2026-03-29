import { supabase } from '@/shared/lib/supabase'
import { DEFAULT_ORGANIZATION_ID } from '@/shared/constants'
import type { AvailabilityType, Product } from '@/shared/types'

function mapStorefrontRow(row: Record<string, unknown>): Product {
  const rawSizes = row.size_codes
  const size_codes =
    Array.isArray(rawSizes) ? (rawSizes as string[]).filter((s) => typeof s === 'string' && s.trim() !== '') : null
  return {
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string) ?? '',
    price: Number(row.price),
    image_url: (row.image_url as string) ?? '',
    availability_type: row.availability_type as AvailabilityType,
    is_active: row.is_active as boolean,
    created_at: row.created_at as string,
    balance_units: Number(row.balance_units ?? 0),
    allow_preorder: Boolean(row.allow_preorder),
    size_codes: size_codes?.length ? size_codes : null,
  }
}

export type StorefrontSizeStockRow = { size_code: string; balance_units: number }

/** Per-size balances for a SKU in an org (matches owner-defined size_codes or OS). */
export async function fetchStorefrontProductStockBySizes(
  productId: string,
  organizationId: string
): Promise<StorefrontSizeStockRow[]> {
  const { data, error } = await supabase.rpc('storefront_product_stock_by_sizes', {
    p_organization_id: organizationId,
    p_product_id: productId,
  })
  if (error) throw error
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    size_code: r.size_code as string,
    balance_units: Number(r.balance_units ?? 0),
  }))
}

/** Client catalog: published SKUs for org + stock / preorder rules (RPC). */
export async function fetchStorefrontProducts(
  organizationId: string = DEFAULT_ORGANIZATION_ID
): Promise<Product[]> {
  const { data, error } = await supabase.rpc('storefront_products_for_organization', {
    p_organization_id: organizationId,
  })
  if (error) throw error
  return ((data ?? []) as Record<string, unknown>[]).map(mapStorefrontRow)
}

export async function fetchStorefrontProductById(
  productId: string,
  organizationId: string = DEFAULT_ORGANIZATION_ID
): Promise<Product | null> {
  const { data, error } = await supabase.rpc('storefront_product_by_id', {
    p_organization_id: organizationId,
    p_product_id: productId,
  })
  if (error) throw error
  const rows = data as Record<string, unknown>[] | null
  const row = rows?.[0]
  if (!row) return null
  return mapStorefrontRow(row)
}

export async function fetchProducts(): Promise<Product[]> {
  return fetchStorefrontProducts()
}

export async function fetchProductById(id: string): Promise<Product | null> {
  return fetchStorefrontProductById(id)
}
