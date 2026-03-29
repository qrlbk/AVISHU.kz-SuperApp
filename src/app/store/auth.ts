import { create } from 'zustand'
import type { User } from '@/shared/types'
import { supabase } from '@/shared/lib/supabase'
import { fetchUserProfile, signInWithEmail, signOut as apiSignOut } from '@/entities/user/api/users'

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null

  initialize: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id)
        if (profile) {
          set({ user: profile, isAuthenticated: true, isLoading: false })
          return
        }
      }
      set({ user: null, isAuthenticated: false, isLoading: false })
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null })
    try {
      const { user: authUser } = await signInWithEmail(email, password)
      if (!authUser) throw new Error('Authentication failed')

      const profile = await fetchUserProfile(authUser.id)
      if (!profile) throw new Error('User profile not found')

      set({ user: profile, isAuthenticated: true, isLoading: false })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed'
      set({ error: message, isLoading: false })
      throw err
    }
  },

  logout: async () => {
    await apiSignOut()
    set({ user: null, isAuthenticated: false })
  },

  clearError: () => set({ error: null }),
}))
