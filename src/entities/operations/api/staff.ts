import { supabase } from '@/shared/lib/supabase'
import type { User, UserRole } from '@/shared/types'

export async function fetchStaffByOrganization(organizationId: string): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('organization_id', organizationId)
    .order('full_name')

  if (error) throw error
  return (data ?? []) as User[]
}

/** Non-client users across the network (owner RLS). */
export async function fetchNetworkStaff(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .in('role', ['manager', 'warehouse', 'production', 'franchisee', 'owner'])
    .order('organization_id', { ascending: true })
    .order('full_name', { ascending: true })

  if (error) throw error
  return (data ?? []) as User[]
}

export async function inviteStaffMember(payload: {
  email: string
  full_name: string
  role: UserRole
  password: string
  organization_id?: string | null
  production_unit_id?: string | null
  franchise_id?: string | null
}): Promise<{ ok: boolean; message?: string; user_id?: string }> {
  const { data, error } = await supabase.functions.invoke<{ ok: boolean; message?: string; user_id?: string }>(
    'invite-staff',
    { body: payload }
  )
  if (error) {
    return { ok: false, message: error.message }
  }
  return data ?? { ok: false, message: 'Unknown error' }
}

export async function deactivateStaffMember(userId: string): Promise<{ ok: boolean; message?: string }> {
  const { data, error } = await supabase.rpc('deactivate_staff', { p_user_id: userId })
  if (error) {
    return { ok: false, message: error.message }
  }
  const row = data as { ok?: boolean; error?: string } | undefined
  if (row?.ok === false) {
    return { ok: false, message: row.error ?? 'deactivate_failed' }
  }
  return { ok: true }
}
