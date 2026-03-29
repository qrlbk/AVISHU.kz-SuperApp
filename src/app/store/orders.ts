import { create } from 'zustand'
import type { Order, OrderStatus, OrderType, UserRole } from '@/shared/types'
import {
  fetchOrdersByClient,
  fetchOrdersByFranchisee,
  fetchOrdersByProductionUnit,
  fetchOrdersNetwork,
  fetchOrdersByOrganization,
  createOrder as apiCreateOrder,
  updateOrderStatus as apiUpdateOrderStatus,
  subscribeToOrders,
} from '@/entities/order/api/orders'
import { canTransition } from '@/entities/order/model/fsm'

export interface LoadOrdersContext {
  userId: string
  organizationId?: string | null
  unitId?: string | null
}

interface OrdersState {
  orders: Order[]
  isLoading: boolean
  error: string | null
  unsubscribe: (() => void) | null

  loadOrders: (role: UserRole, ctx: LoadOrdersContext) => Promise<void>
  createOrder: (params: {
    clientId: string
    productId: string
    franchiseeId: string
    productionUnitId: string
    orderType: OrderType
    totalAmount: number
    preferredReadyDate?: string
    organizationId?: string | null
    sizeCode?: string | null
  }) => Promise<Order>
  transitionOrder: (
    orderId: string,
    newStatus: OrderStatus,
    actorId: string,
    role: UserRole,
    opts?: { setOrganizationId?: string | null }
  ) => Promise<void>
  startRealtimeSubscription: (role: UserRole, ctx: LoadOrdersContext) => void
  stopRealtimeSubscription: () => void
}

export const useOrdersStore = create<OrdersState>((set, get) => ({
  orders: [],
  isLoading: false,
  error: null,
  unsubscribe: null,

  loadOrders: async (role, ctx) => {
    set({ isLoading: true, error: null })
    try {
      let orders: Order[]
      switch (role) {
        case 'client':
          orders = await fetchOrdersByClient(ctx.userId)
          break
        case 'franchisee':
          orders = await fetchOrdersByFranchisee(ctx.userId)
          break
        case 'production':
          orders = await fetchOrdersByProductionUnit(ctx.unitId || '')
          break
        case 'owner':
          orders = await fetchOrdersNetwork()
          break
        case 'manager':
        case 'warehouse':
          if (!ctx.organizationId) {
            orders = []
          } else {
            orders = await fetchOrdersByOrganization(ctx.organizationId)
          }
          break
        default:
          orders = []
      }
      set({ orders, isLoading: false })
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false })
    }
  },

  createOrder: async (params) => {
    const order = await apiCreateOrder(params)
    set((state) => ({ orders: [order, ...state.orders] }))
    return order
  },

  transitionOrder: async (orderId, newStatus, actorId, role, opts) => {
    const order = get().orders.find((o) => o.id === orderId)
    if (!order) throw new Error('Order not found')
    if (!canTransition(order.status, newStatus, role)) {
      throw new Error(`Cannot transition from ${order.status} to ${newStatus}`)
    }

    const updated = await apiUpdateOrderStatus(
      orderId,
      newStatus,
      actorId,
      order.status,
      opts?.setOrganizationId !== undefined
        ? { setOrganizationId: opts.setOrganizationId }
        : undefined
    )
    set((state) => ({
      orders: state.orders.map((o) => (o.id === orderId ? updated : o)),
    }))
  },

  startRealtimeSubscription: (role, ctx) => {
    const prev = get().unsubscribe
    if (prev) prev()

    let filter: { column: string; value: string } | null = null
    switch (role) {
      case 'client':
        filter = { column: 'client_id', value: ctx.userId }
        break
      case 'franchisee':
        filter = { column: 'franchisee_id', value: ctx.userId }
        break
      case 'production':
        filter = { column: 'production_unit_id', value: ctx.unitId || '' }
        break
      case 'manager':
      case 'warehouse':
        if (ctx.organizationId) {
          filter = { column: 'organization_id', value: ctx.organizationId }
        }
        break
      case 'owner':
        filter = null
        break
      default:
        filter = null
    }

    if (!filter && role !== 'owner') {
      set({ unsubscribe: null })
      return
    }

    const unsub = subscribeToOrders(
      filter,
      (newOrder) => {
        set((state) => {
          const exists = state.orders.some((o) => o.id === newOrder.id)
          if (exists) return state
          return { orders: [newOrder, ...state.orders] }
        })
      },
      (updatedOrder) => {
        set((state) => ({
          orders: state.orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
        }))
      }
    )

    set({ unsubscribe: unsub })
  },

  stopRealtimeSubscription: () => {
    const unsub = get().unsubscribe
    if (unsub) unsub()
    set({ unsubscribe: null })
  },
}))
