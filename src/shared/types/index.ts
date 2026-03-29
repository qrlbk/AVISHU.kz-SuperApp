export type UserRole =
  | 'client'
  | 'franchisee'
  | 'production'
  | 'owner'
  | 'manager'
  | 'warehouse'

export type OrderStatus =
  | 'created'
  | 'accepted'
  | 'queued_for_production'
  | 'in_production'
  | 'ready'
  | 'cancelled'

export type AvailabilityType = 'in_stock' | 'preorder'
export type OrderType = 'in_stock' | 'preorder'

export interface Organization {
  id: string
  name: string
  slug: string
  timezone: string
  created_at: string
  alert_fabric_low_meters?: number
  alert_product_low_units?: number
  default_checkout_franchisee_id?: string | null
  default_checkout_production_unit_id?: string | null
}

export interface StockAlert {
  id: string
  organization_id: string
  alert_type: 'fabric' | 'product'
  fabric_id: string | null
  product_id: string | null
  size_code: string | null
  balance_after_numeric: number
  threshold_numeric: number
  created_at: string
  /** Joined for display */
  fabric_name?: string | null
  product_title?: string | null
  organization_name?: string | null
}

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  phone: string | null
  franchise_id: string | null
  production_unit_id: string | null
  organization_id: string | null
  is_active?: boolean
  invited_by?: string | null
  created_at: string
  updated_at?: string
}

export interface Product {
  id: string
  title: string
  description: string
  price: number
  image_url: string
  /** Optional extra images when provided by API / DB */
  gallery_urls?: string[] | null
  /** Optional merchandising category */
  category?: string | null
  availability_type: AvailabilityType
  is_active: boolean
  created_at: string
  /** Populated by storefront RPC for org-filtered catalog */
  balance_units?: number
  allow_preorder?: boolean
  /** Owner-defined size grid; null/empty = one-size (OS) for stock and checkout */
  size_codes?: string[] | null
}

export interface OrganizationProductListing {
  organization_id: string
  product_id: string
  is_published: boolean
  allow_preorder: boolean
  updated_at: string
}

export interface ProductStockLevelRow {
  organization_id: string
  product_id: string
  size_code: string
  balance_units: number
}

export interface ProductStockMovement {
  id: string
  organization_id: string
  product_id: string
  size_code: string
  delta_units: number
  reason: string
  order_id: string | null
  recorded_by: string
  created_at: string
}

export interface ProductFabricNormRow {
  id: string
  product_id: string
  fabric_id: string
  planned_meters: number
}

export interface Order {
  id: string
  client_id: string
  product_id: string
  franchisee_id: string | null
  production_unit_id: string | null
  organization_id: string | null
  status: OrderStatus
  order_type: OrderType
  preferred_ready_date: string | null
  total_amount: number
  size_code?: string | null
  created_at: string
  updated_at: string
  sla_target_at?: string | null
  sla_breached_at?: string | null
  product?: Product
  client?: User
}

export interface OrderEvent {
  id: string
  order_id: string
  event_type: string
  from_status: OrderStatus | null
  to_status: OrderStatus
  actor_id: string
  created_at: string
  duration_seconds?: number | null
  metadata?: Record<string, unknown>
}

export interface StaffActivityLog {
  id: string
  actor_id: string
  organization_id: string | null
  action_key: string
  target_type: string | null
  target_id: string | null
  payload: Record<string, unknown>
  created_at: string
  actor?: Pick<User, 'id' | 'full_name' | 'email' | 'role'>
  organization?: Pick<Organization, 'id' | 'name'> | null
}

export interface OrderAssignment {
  id: string
  order_id: string
  assignee_id: string
  role: string
  assigned_at: string
  released_at: string | null
}

export interface StaffCapacityRow {
  id: string
  user_id: string
  organization_id: string
  daily_capacity_minutes: number
  effective_from: string
}

export interface Fabric {
  id: string
  organization_id: string
  name: string
  color: string | null
  sku: string | null
  unit: string
  created_at: string
}

export interface FabricStockLevel {
  organization_id: string
  fabric_id: string
  balance_meters: number
}

export interface LoyaltyProfile {
  id: string
  client_id: string
  points: number
  level: string
  progress_percent: number
}

export interface LoyaltyPointEvent {
  id: string
  client_id: string
  order_id: string | null
  delta: number
  balance_after: number
  reason: string
  created_at: string
}

export type FetchLoyaltyProfileResult =
  | { status: 'ok'; profile: LoyaltyProfile }
  | { status: 'missing' }
  | { status: 'error'; message?: string }

export type FetchLoyaltyHistoryResult =
  | { status: 'ok'; events: LoyaltyPointEvent[] }
  | { status: 'error'; message?: string }
