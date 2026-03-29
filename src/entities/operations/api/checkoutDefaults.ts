import { supabase } from '@/shared/lib/supabase'

export type CheckoutDefaultsSnapshot = {
  default_checkout_franchisee_id: string | null
  default_checkout_production_unit_id: string | null
}

export type FranchiseeOption = { id: string; full_name: string; email: string }
export type ProductionUnitOption = { unit_id: string; display: string }

export async function fetchCheckoutDefaults(organizationId: string): Promise<CheckoutDefaultsSnapshot | null> {
  const { data, error } = await supabase
    .from('organizations')
    .select('default_checkout_franchisee_id, default_checkout_production_unit_id')
    .eq('id', organizationId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    default_checkout_franchisee_id:
      (data.default_checkout_franchisee_id as string | null | undefined) ?? null,
    default_checkout_production_unit_id:
      (data.default_checkout_production_unit_id as string | null | undefined) ?? null,
  }
}

export async function fetchFranchiseeOptions(organizationId: string): Promise<FranchiseeOption[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id, full_name, email')
    .eq('organization_id', organizationId)
    .eq('role', 'franchisee')
    .order('full_name')
  if (error) throw error
  return (data ?? []) as FranchiseeOption[]
}

export async function fetchProductionUnitOptions(organizationId: string): Promise<ProductionUnitOption[]> {
  const { data, error } = await supabase
    .from('users')
    .select('production_unit_id, full_name')
    .eq('organization_id', organizationId)
    .eq('role', 'production')
    .not('production_unit_id', 'is', null)
    .order('production_unit_id')
  if (error) throw error

  const rows = (data ?? []) as { production_unit_id: string; full_name: string }[]
  const map = new Map<string, string>()
  for (const r of rows) {
    const u = r.production_unit_id
    if (!map.has(u)) map.set(u, r.full_name)
  }
  return [...map.entries()].map(([unit_id, name]) => ({
    unit_id,
    display: `${unit_id} — ${name}`,
  }))
}

export async function saveCheckoutDefaults(params: {
  franchiseeId: string | null
  productionUnitId: string | null
}): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc('set_organization_checkout_defaults', {
    p_franchisee_id: params.franchiseeId,
    p_production_unit_id: params.productionUnitId,
  })
  if (error) return { ok: false, error: error.message }
  const row = data as { ok?: boolean; error?: string } | undefined
  if (row?.ok === false) return { ok: false, error: row.error ?? 'save_failed' }
  return { ok: true }
}
