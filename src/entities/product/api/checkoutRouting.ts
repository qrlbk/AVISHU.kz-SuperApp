import { supabase } from '@/shared/lib/supabase'

export type CheckoutRouting = {
  franchiseeId: string | null
  productionUnitId: string | null
}

/** Org defaults if set; else least-loaded franchisee + production unit (SECURITY DEFINER RPC). */
export async function fetchCheckoutRouting(organizationId: string): Promise<CheckoutRouting> {
  const { data, error } = await supabase.rpc('storefront_checkout_routing', {
    p_organization_id: organizationId,
  })
  if (error) throw error
  const row = data as { franchisee_id?: string | null; production_unit_id?: string | null } | null
  return {
    franchiseeId: row?.franchisee_id ?? null,
    productionUnitId: row?.production_unit_id ?? null,
  }
}
