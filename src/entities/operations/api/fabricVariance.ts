import { supabase } from '@/shared/lib/supabase'

export type NormFabricOption = {
  fabric_id: string
  name: string
  planned_meters: number
}

/** Fabrics linked to a product via norms (for production variance UI). */
export async function fetchNormFabricsForProduct(productId: string): Promise<NormFabricOption[]> {
  const { data, error } = await supabase
    .from('product_fabric_norms')
    .select('planned_meters, fabric_id, fabrics ( name )')
    .eq('product_id', productId)

  if (error) throw error
  return (data ?? []).map((r: Record<string, unknown>) => {
    const fabrics = r.fabrics as { name?: string } | null
    return {
      fabric_id: r.fabric_id as string,
      name: fabrics?.name ?? (r.fabric_id as string).slice(0, 8),
      planned_meters: Number(r.planned_meters),
    }
  })
}

export async function reportProductionFabricVariance(params: {
  orderId: string
  fabricId: string
  extraMeters: number
  reason?: string | null
}): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('production_report_fabric_variance', {
    p_order_id: params.orderId,
    p_fabric_id: params.fabricId,
    p_extra_meters: params.extraMeters,
    p_reason: params.reason ?? '',
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  const row = data as { ok?: boolean; error?: string } | null
  if (!row?.ok) {
    return { ok: false, error: row?.error ?? 'unknown' }
  }
  return { ok: true }
}

/** Reverts planned fabric consumption (manager/owner only, server-side). */
export async function revertPlannedFabricConsumption(orderId: string): Promise<{
  ok: boolean
  error?: string
}> {
  const { data, error } = await supabase.rpc('revert_planned_fabric_consumption', {
    p_order_id: orderId,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  const row = data as { ok?: boolean; error?: string } | null
  if (!row?.ok) {
    return { ok: false, error: row?.error ?? 'unknown' }
  }
  return { ok: true }
}
