import { supabase } from '@/shared/lib/supabase'
import type { AvailabilityType, Product } from '@/shared/types'

export async function fetchOwnerProducts(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Product[]
}

export async function insertOwnerProduct(row: {
  title: string
  description: string
  price: number
  image_url: string
  availability_type: AvailabilityType
  is_active: boolean
  size_codes?: string[] | null
}): Promise<Product> {
  const { data, error } = await supabase.from('products').insert(row).select().single()
  if (error) throw error
  return data as Product
}

export async function updateOwnerProduct(
  id: string,
  patch: Partial<{
    title: string
    description: string
    price: number
    image_url: string
    availability_type: AvailabilityType
    is_active: boolean
    size_codes: string[] | null
  }>
): Promise<void> {
  const { error } = await supabase.from('products').update(patch).eq('id', id)
  if (error) throw error
}
