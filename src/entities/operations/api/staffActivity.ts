import { supabase } from '@/shared/lib/supabase'
import type { StaffActivityLog } from '@/shared/types'

const selectWithRelations =
  'id, actor_id, created_at, action_key, target_type, target_id, payload, organization_id, actor:users!staff_activity_log_actor_id_fkey(id, full_name, email, role), organization:organizations(id, name)'

function mapRow(row: Record<string, unknown>): StaffActivityLog {
  const actor = row.actor as StaffActivityLog['actor'] | null
  const organization = row.organization as StaffActivityLog['organization'] | null
  return {
    id: row.id as string,
    actor_id: row.actor_id as string,
    organization_id: (row.organization_id as string | null) ?? null,
    action_key: row.action_key as string,
    target_type: (row.target_type as string | null) ?? null,
    target_id: (row.target_id as string | null) ?? null,
    payload: (row.payload as Record<string, unknown>) ?? {},
    created_at: row.created_at as string,
    actor: actor ?? undefined,
    organization: organization ?? undefined,
  }
}

export async function fetchStaffActivityLogs(limit = 400): Promise<StaffActivityLog[]> {
  const { data, error } = await supabase
    .from('staff_activity_log')
    .select(selectWithRelations)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data ?? []).map((row) => mapRow(row as Record<string, unknown>))
}
