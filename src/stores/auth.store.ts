import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AdminUser } from '@/types/api'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: AdminUser | null
  setSession: (payload: { accessToken: string; refreshToken: string; user: AdminUser }) => void
  setAccessToken: (accessToken: string, refreshToken?: string) => void
  setUser: (user: AdminUser) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: ({ accessToken, refreshToken, user }) => set({ accessToken, refreshToken, user }),
      setAccessToken: (accessToken, refreshToken) =>
        set((s) => ({ accessToken, refreshToken: refreshToken ?? s.refreshToken })),
      setUser: (user) => set({ user }),
      clearSession: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: 'ui-saas-auth',
    },
  ),
)
