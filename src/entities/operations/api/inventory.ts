import { supabase } from '@/shared/lib/supabase'
import type {
  OrganizationProductListing,
  Product,
  ProductFabricNormRow,
  ProductStockLevelRow,
  ProductStockMovement,
} from '@/shared/types'

export async function countProductFabricNormsForProduct(productId: string): Promise<number> {
  const { count, error } = await supabase
    .from('product_fabric_norms')
    .select('*', { count: 'exact', head: true })
    .eq('product_id', productId)

  if (error) throw error
  return count ?? 0
}

export async function fetchListingsByOrganization(
  organizationId: string
): Promise<OrganizationProductListing[]> {
  const { data, error } = await supabase
    .from('organization_product_listings')
    .select('*')
    .eq('organization_id', organizationId)

  if (error) throw error
  return (data ?? []) as OrganizationProductListing[]
}

export async function upsertOrganizationListing(params: {
  organizationId: string
  productId: string
  isPublished: boolean
  allowPreorder: boolean
}): Promise<void> {
  const { error } = await supabase.from('organization_product_listings').upsert(
    {
      organization_id: params.organizationId,
      product_id: params.productId,
      is_published: params.isPublished,
      allow_preorder: params.allowPreorder,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'organization_id,product_id' }
  )
  if (error) throw error
}

export async function deleteOrganizationListing(
  organizationId: string,
  productId: string
): Promise<void> {
  const { error } = await supabase
    .from('organization_product_listings')
    .delete()
    .eq('organization_id', organizationId)
    .eq('product_id', productId)
  if (error) throw error
}

export async function fetchProductStockLevels(
  organizationId: string
): Promise<ProductStockLevelRow[]> {
  const { data, error } = await supabase
    .from('product_stock_levels')
    .select('*')
    .eq('organization_id', organizationId)

  if (error) throw error
  return (data ?? []).map((r) => ({
    organization_id: r.organization_id as string,
    product_id: r.product_id as string,
    size_code: (r.size_code as string) ?? 'OS',
    balance_units: Number(r.balance_units),
  }))
}

export async function fetchProductStockMovements(
  organizationId: string,
  limit = 80
): Promise<ProductStockMovement[]> {
  const { data, error } = await supabase
    .from('product_stock_movements')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data ?? []) as ProductStockMovement[]
}

export async function insertProductStockMovement(params: {
  organizationId: string
  productId: string
  deltaUnits: number
  reason: string
  orderId?: string | null
  recordedBy: string
  sizeCode?: string
}): Promise<void> {
  const { error } = await supabase.from('product_stock_movements').insert({
    organization_id: params.organizationId,
    product_id: params.productId,
    size_code: params.sizeCode ?? 'OS',
    delta_units: params.deltaUnits,
    reason: params.reason,
    order_id: params.orderId ?? null,
    recorded_by: params.recordedBy,
  })
  if (error) throw error
}

export type ProductFabricNormWithMeta = ProductFabricNormRow & {
  product_title?: string
  fabric_name?: string
}

export async function fetchProductFabricNormsForOrganization(
  organizationId: string
): Promise<ProductFabricNormWithMeta[]> {
  const { data: fabricRows, error: fe } = await supabase
    .from('fabrics')
    .select('id, name')
    .eq('organization_id', organizationId)
  if (fe) throw fe
  const fabricIds = (fabricRows ?? []).map((f) => f.id as string)
  const fabricNameById = new Map((fabricRows ?? []).map((f) => [f.id as string, f.name as string]))
  if (fabricIds.length === 0) return []

  const { data, error } = await supabase
    .from('product_fabric_norms')
    .select(
      `
      id,
      product_id,
      fabric_id,
      planned_meters,
      products ( title )
    `
    )
    .in('fabric_id', fabricIds)

  if (error) throw error
  return (data ?? []).map((r: Record<string, unknown>) => {
    const products = r.products as { title?: string } | null
    const fid = r.fabric_id as string
    return {
      id: r.id as string,
      product_id: r.product_id as string,
      fabric_id: fid,
      planned_meters: Number(r.planned_meters),
      product_title: products?.title,
      fabric_name: fabricNameById.get(fid),
    }
  })
}

export async function insertProductFabricNorm(params: {
  productId: string
  fabricId: string
  plannedMeters: number
}): Promise<void> {
  const { error } = await supabase.from('product_fabric_norms').insert({
    product_id: params.productId,
    fabric_id: params.fabricId,
    planned_meters: params.plannedMeters,
  })
  if (error) throw error
}

/** Several norms for one product in one request (UNIQUE product_id+fabric_id must hold). */
export async function insertProductFabricNormsBatch(
  productId: string,
  lines: { fabricId: string; plannedMeters: number }[]
): Promise<void> {
  if (lines.length === 0) return
  const rows = lines.map((l) => ({
    product_id: productId,
    fabric_id: l.fabricId,
    planned_meters: l.plannedMeters,
  }))
  const { error } = await supabase.from('product_fabric_norms').insert(rows)
  if (error) throw error
}

export async function updateProductFabricNorm(
  id: string,
  plannedMeters: number
): Promise<void> {
  const { error } = await supabase
    .from('product_fabric_norms')
    .update({ planned_meters: plannedMeters })
    .eq('id', id)
  if (error) throw error
}

export async function deleteProductFabricNorm(id: string): Promise<void> {
  const { error } = await supabase.from('product_fabric_norms').delete().eq('id', id)
  if (error) throw error
}

/** Active global products for manager assortment UI (RLS: authenticated read). */
export async function fetchActiveProductsCatalog(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('title')

  if (error) throw error
  return (data ?? []) as Product[]
}
