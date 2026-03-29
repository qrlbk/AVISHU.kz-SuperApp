import { supabase } from '@/shared/lib/supabase'
import type {
  FetchLoyaltyHistoryResult,
  FetchLoyaltyProfileResult,
  LoyaltyPointEvent,
  LoyaltyProfile,
} from '@/shared/types'

export async function ensureLoyaltyProfile(): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase.rpc('ensure_loyalty_profile')
  if (error) return { ok: false, message: error.message }
  return { ok: true }
}

export async function fetchLoyaltyProfile(
  clientId: string
): Promise<FetchLoyaltyProfileResult> {
  const { data, error } = await supabase
    .from('loyalty_profiles')
    .select('*')
    .eq('client_id', clientId)
    .maybeSingle()

  if (error) return { status: 'error', message: error.message }
  if (data == null) return { status: 'missing' }
  return { status: 'ok', profile: data as LoyaltyProfile }
}

export async function fetchLoyaltyHistory(
  clientId: string,
  limit = 20
): Promise<FetchLoyaltyHistoryResult> {
  const { data, error } = await supabase
    .from('loyalty_point_events')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) return { status: 'error', message: error.message }
  return { status: 'ok', events: (data ?? []) as LoyaltyPointEvent[] }
}
