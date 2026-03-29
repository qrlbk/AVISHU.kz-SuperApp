import { supabase } from '@/shared/lib/supabase'
import type { OrderAssignment, StaffCapacityRow } from '@/shared/types'

export async function fetchAssignmentsForOrganization(organizationId: string): Promise<OrderAssignment[]> {
  const { data, error } = await supabase
    .from('order_assignments')
    .select('*, orders(organization_id)')
    .is('released_at', null)

  if (error) throw error
  const rows = (data ?? []) as (OrderAssignment & { orders: { organization_id: string } | null })[]
  return rows
    .filter((r) => r.orders?.organization_id === organizationId)
    .map(
      (r) =>
        ({
          id: r.id,
          order_id: r.order_id,
          assignee_id: r.assignee_id,
          role: r.role,
          assigned_at: r.assigned_at,
          released_at: r.released_at,
        }) as OrderAssignment
    )
}

export async function createOrderAssignment(params: {
  orderId: string
  assigneeId: string
  role?: string
}): Promise<void> {
  const { error } = await supabase.from('order_assignments').insert({
    order_id: params.orderId,
    assignee_id: params.assigneeId,
    role: params.role ?? 'production',
  })
  if (error) throw error
}

export async function fetchStaffCapacity(organizationId: string): Promise<StaffCapacityRow[]> {
  const { data, error } = await supabase
    .from('staff_capacity')
    .select('*')
    .eq('organization_id', organizationId)
    .order('effective_from', { ascending: false })

  if (error) throw error
  return (data ?? []) as StaffCapacityRow[]
}
