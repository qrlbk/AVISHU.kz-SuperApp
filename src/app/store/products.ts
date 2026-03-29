import { create } from 'zustand'
import type { Product } from '@/shared/types'
import { DEFAULT_ORGANIZATION_ID } from '@/shared/constants'
import { fetchStorefrontProductById, fetchStorefrontProducts } from '@/entities/product/api/products'

interface ProductsState {
  products: Product[]
  selectedProduct: Product | null
  isLoading: boolean

  loadProducts: (organizationId?: string) => Promise<void>
  selectProduct: (id: string, organizationId?: string) => Promise<void>
  clearSelection: () => void
}

export const useProductsStore = create<ProductsState>((set) => ({
  products: [],
  selectedProduct: null,
  isLoading: false,

  loadProducts: async (organizationId = DEFAULT_ORGANIZATION_ID) => {
    set({ isLoading: true })
    try {
      const products = await fetchStorefrontProducts(organizationId)
      set({ products, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  selectProduct: async (id: string, organizationId = DEFAULT_ORGANIZATION_ID) => {
    set({ isLoading: true })
    try {
      const product = await fetchStorefrontProductById(id, organizationId)
      set({ selectedProduct: product, isLoading: false })
    } catch {
      set({ selectedProduct: null, isLoading: false })
    }
  },

  clearSelection: () => set({ selectedProduct: null }),
}))
