import { supabase } from '@/shared/lib/supabase'
import type { StockAlert } from '@/shared/types'

type StockAlertRow = {
  id: string
  organization_id: string
  alert_type: string
  fabric_id: string | null
  product_id: string | null
  size_code: string | null
  balance_after_numeric: number
  threshold_numeric: number
  created_at: string
  fabrics: { name: string } | null
  products: { title: string } | null
  organizations: { name: string } | null
}

const STOCK_ALERT_SELECT = `
      id,
      organization_id,
      alert_type,
      fabric_id,
      product_id,
      size_code,
      balance_after_numeric,
      threshold_numeric,
      created_at,
      fabrics ( name ),
      products ( title ),
      organizations ( name )
    `

function mapStockAlertRow(r: StockAlertRow): StockAlert {
  return {
    id: r.id,
    organization_id: r.organization_id,
    alert_type: r.alert_type === 'product' ? 'product' : 'fabric',
    fabric_id: r.fabric_id,
    product_id: r.product_id,
    size_code: r.size_code,
    balance_after_numeric: Number(r.balance_after_numeric),
    threshold_numeric: Number(r.threshold_numeric),
    created_at: r.created_at,
    fabric_name: r.fabrics?.name ?? null,
    product_title: r.products?.title ?? null,
    organization_name: r.organizations?.name ?? null,
  }
}

export async function fetchStockAlerts(organizationId: string, limit = 150): Promise<StockAlert[]> {
  const { data, error } = await supabase
    .from('stock_alerts')
    .select(STOCK_ALERT_SELECT)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data as unknown as StockAlertRow[] | null)?.map((r) => mapStockAlertRow(r)) ?? []
}

/** All alerts across organizations (RLS: owner sees all). */
export async function fetchStockAlertsForOwner(limit = 200): Promise<StockAlert[]> {
  const { data, error } = await supabase
    .from('stock_alerts')
    .select(STOCK_ALERT_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data as unknown as StockAlertRow[] | null)?.map((r) => mapStockAlertRow(r)) ?? []
}
