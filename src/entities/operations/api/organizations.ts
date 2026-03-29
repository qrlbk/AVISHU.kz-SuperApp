import { supabase } from '@/shared/lib/supabase'
import type { Organization } from '@/shared/types'

export async function fetchOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase.from('organizations').select('*').order('name')
  if (error) throw error
  return (data ?? []) as Organization[]
}
