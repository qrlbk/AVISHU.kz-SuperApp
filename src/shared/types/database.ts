/**
 * Reference types (stock_alerts, organizations checkout fields, key RPCs).
 * Client uses untyped `createClient()`; run `npm run supabase:types` for a full dump to database.generated.ts.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type AnyRow = Record<string, unknown>
type AnyTable = {
  Row: AnyRow
  Insert: AnyRow
  Update: AnyRow
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      users: AnyTable
      orders: AnyTable
      order_events: AnyTable
      products: AnyTable
      organizations: {
        Row: {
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
        Insert: AnyRow
        Update: AnyRow
        Relationships: []
      }
      fabrics: AnyTable
      fabric_stock_movements: AnyTable
      product_fabric_norms: AnyTable
      organization_product_listings: AnyTable
      product_stock_movements: AnyTable
      order_assignments: AnyTable
      staff_capacity: AnyTable
      loyalty_profiles: AnyTable
      loyalty_point_events: AnyTable
      order_fabric_consumption: AnyTable
      staff_activity_log: AnyTable
      stock_alerts: {
        Row: {
          id: string
          organization_id: string
          alert_type: string
          fabric_id: string | null
          product_id: string | null
          size_code: string | null
          balance_after_numeric: number
          threshold_numeric: number
          created_at: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: {
      product_stock_levels: { Row: AnyRow; Relationships: [] }
      fabric_stock_levels: { Row: AnyRow; Relationships: [] }
    }
    Functions: {
      storefront_checkout_routing: {
        Args: { p_organization_id: string }
        Returns: Json
      }
      set_organization_checkout_defaults: {
        Args: { p_franchisee_id?: string | null; p_production_unit_id?: string | null }
        Returns: Json
      }
      deactivate_staff: {
        Args: { p_user_id: string }
        Returns: Json
      }
      mark_sla_breaches: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
    }
    Enums: Record<string, never>
  }
}
