import { supabase } from '@/shared/lib/supabase'
import type { Order, OrderEvent, OrderStatus, OrderType } from '@/shared/types'

export async function fetchOrdersByClient(clientId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, product:products(*)')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Order[]
}

export async function fetchOrdersByFranchisee(franchiseeId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
    .eq('franchisee_id', franchiseeId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Order[]
}

export async function fetchOrdersByProductionUnit(unitId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
    .eq('production_unit_id', unitId)
    .in('status', ['queued_for_production', 'in_production', 'ready'])
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as Order[]
}

export async function fetchOrdersNetwork(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Order[]
}

export async function fetchOrdersByOrganization(organizationId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Order[]
}

export async function fetchOrderEvents(orderId: string): Promise<OrderEvent[]> {
  const { data, error } = await supabase
    .from('order_events')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as OrderEvent[]
}

export async function createOrder(params: {
  clientId: string
  productId: string
  franchiseeId: string
  productionUnitId: string
  orderType: OrderType
  totalAmount: number
  preferredReadyDate?: string
  organizationId?: string | null
  sizeCode?: string | null
}): Promise<Order> {
  const { data, error } = await supabase
    .from('orders')
    .insert({
      client_id: params.clientId,
      product_id: params.productId,
      franchisee_id: params.franchiseeId,
      production_unit_id: params.productionUnitId,
      order_type: params.orderType,
      total_amount: params.totalAmount,
      preferred_ready_date: params.preferredReadyDate ?? null,
      status: 'created' as OrderStatus,
      organization_id: params.organizationId ?? null,
      size_code: params.sizeCode ?? null,
    })
    .select('*, product:products(*)')
    .single()

  if (error) throw error
  return data as Order
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  _actorId: string,
  _fromStatus: OrderStatus,
  options?: { setOrganizationId?: string | null }
): Promise<Order> {
  const patch: Record<string, unknown> = {
    status: newStatus,
    updated_at: new Date().toISOString(),
  }
  if (options?.setOrganizationId !== undefined) {
    patch.organization_id = options.setOrganizationId
  }

  const { data, error } = await supabase
    .from('orders')
    .update(patch)
    .eq('id', orderId)
    .select('*, product:products(*)')
    .single()

  if (error) throw error

  // order_events row is created by DB trigger trg_orders_append_status_event

  return data as Order
}

export function subscribeToOrders(
  filter: { column: string; value: string } | null,
  onInsert: (order: Order) => void,
  onUpdate: (order: Order) => void
) {
  const channelName = filter ? `orders-${filter.column}-${filter.value}` : 'orders-network-all'
  const insertConfig: {
    event: 'INSERT'
    schema: 'public'
    table: 'orders'
    filter?: string
  } = {
    event: 'INSERT',
    schema: 'public',
    table: 'orders',
  }
  if (filter) {
    insertConfig.filter = `${filter.column}=eq.${filter.value}`
  }
  const updateConfig: {
    event: 'UPDATE'
    schema: 'public'
    table: 'orders'
    filter?: string
  } = {
    event: 'UPDATE',
    schema: 'public',
    table: 'orders',
  }
  if (filter) {
    updateConfig.filter = `${filter.column}=eq.${filter.value}`
  }

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      insertConfig,
      async (payload) => {
        const { data } = await supabase
          .from('orders')
          .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
          .eq('id', payload.new.id)
          .single()
        if (data) onInsert(data as Order)
      }
    )
    .on(
      'postgres_changes',
      updateConfig,
      async (payload) => {
        const { data } = await supabase
          .from('orders')
          .select('*, product:products(*), client:users!orders_client_id_fkey(*)')
          .eq('id', payload.new.id)
          .single()
        if (data) onUpdate(data as Order)
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
