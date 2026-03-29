import { supabase } from '@/shared/lib/supabase'
import type { Fabric, FabricStockLevel } from '@/shared/types'

export type FabricStockMovementRow = {
  id: string
  organization_id: string
  fabric_id: string
  delta_meters: number
  reason: string
  order_id: string | null
  recorded_by: string
  created_at: string
}

export async function insertFabric(params: {
  organizationId: string
  name: string
  color?: string | null
  sku?: string | null
}): Promise<Fabric> {
  const { data, error } = await supabase
    .from('fabrics')
    .insert({
      organization_id: params.organizationId,
      name: params.name,
      color: params.color ?? null,
      sku: params.sku ?? null,
    })
    .select()
    .single()
  if (error) throw error
  return data as Fabric
}

export async function updateFabric(
  fabricId: string,
  patch: Partial<{ name: string; color: string | null; sku: string | null }>
): Promise<void> {
  const { error } = await supabase.from('fabrics').update(patch).eq('id', fabricId)
  if (error) throw error
}

export async function fetchFabricStockMovements(
  organizationId: string,
  limit = 80
): Promise<FabricStockMovementRow[]> {
  const { data, error } = await supabase
    .from('fabric_stock_movements')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data ?? []) as FabricStockMovementRow[]
}

export async function fetchFabrics(organizationId: string): Promise<Fabric[]> {
  const { data, error } = await supabase
    .from('fabrics')
    .select('*')
    .eq('organization_id', organizationId)
    .order('name')

  if (error) throw error
  return (data ?? []) as Fabric[]
}

export async function fetchFabricStockLevels(organizationId: string): Promise<FabricStockLevel[]> {
  const { data, error } = await supabase
    .from('fabric_stock_levels')
    .select('*')
    .eq('organization_id', organizationId)

  if (error) throw error
  return (data ?? []) as FabricStockLevel[]
}

export async function insertFabricMovement(params: {
  organizationId: string
  fabricId: string
  deltaMeters: number
  reason: string
  orderId?: string | null
  recordedBy: string
}): Promise<void> {
  const { error } = await supabase.from('fabric_stock_movements').insert({
    organization_id: params.organizationId,
    fabric_id: params.fabricId,
    delta_meters: params.deltaMeters,
    reason: params.reason,
    order_id: params.orderId ?? null,
    recorded_by: params.recordedBy,
  })
  if (error) throw error
}
