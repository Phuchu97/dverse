'use client'

import { create } from 'zustand'
import { appApi } from '@/lib/api/app'
import { getAccessToken, setAccessToken } from '@/lib/api/client'
import { teardownPushNotifications } from '@/lib/push-notifications'
import type { AppUser } from '@/lib/api/types'

type AuthState = {
  user: AppUser | null
  isLoading: boolean
  isInitialized: boolean
  init: () => Promise<void>
  loginAsGuest: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, nickname?: string) => Promise<void>
  oauthGoogle: (idToken: string) => Promise<void>
  oauthFacebook: (accessToken: string) => Promise<void>
  logout: () => void
  setUser: (user: AppUser | null) => void
}

function persistTokens(accessToken: string, refreshToken: string) {
  setAccessToken(accessToken)
  if (typeof window !== 'undefined') {
    localStorage.setItem('dverse-refresh-token', refreshToken)
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  isInitialized: false,

  init: async () => {
    if (get().isInitialized) return
    set({ isLoading: true })
    try {
      const refreshToken =
        typeof window !== 'undefined' ? localStorage.getItem('dverse-refresh-token') : null
      if (refreshToken) {
        const { refreshAccessToken } = await import('@/lib/api/client')
        const token = await refreshAccessToken()
        if (token) {
          const user = await appApi.me()
          set({ user, isInitialized: true })
          return
        }
      }
      if (!getAccessToken()) {
        const res = await appApi.guest()
        persistTokens(res.accessToken, res.refreshToken)
        set({ user: res.user, isInitialized: true })
      }
    } catch {
      try {
        const res = await appApi.guest()
        persistTokens(res.accessToken, res.refreshToken)
        set({ user: res.user, isInitialized: true })
      } catch {
        set({ user: null, isInitialized: true })
      }
    } finally {
      set({ isLoading: false })
    }
  },

  loginAsGuest: async () => {
    const res = await appApi.guest()
    persistTokens(res.accessToken, res.refreshToken)
    set({ user: res.user })
  },

  login: async (email, password) => {
    const res = await appApi.login({ email, password })
    persistTokens(res.accessToken, res.refreshToken)
    set({ user: res.user })
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dverse-just-logged-in', '1')
    }
  },

  register: async (email, password, nickname) => {
    const res = await appApi.register({ email, password, nickname })
    persistTokens(res.accessToken, res.refreshToken)
    set({ user: res.user })
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dverse-just-logged-in', '1')
    }
  },

  oauthGoogle: async (idToken) => {
    const res = await appApi.oauthGoogle(idToken)
    persistTokens(res.accessToken, res.refreshToken)
    set({ user: res.user })
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dverse-just-logged-in', '1')
    }
  },

  oauthFacebook: async (accessToken) => {
    const res = await appApi.oauthFacebook(accessToken)
    persistTokens(res.accessToken, res.refreshToken)
    set({ user: res.user })
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('dverse-just-logged-in', '1')
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      // gỡ FCM token khi vẫn còn access token để request được xác thực
      void teardownPushNotifications()
      localStorage.removeItem('dverse-refresh-token')
    }
    setAccessToken(null)
    set({ user: null })
    get().loginAsGuest()
  },

  setUser: (user) => set({ user }),
}))

export function useIsGuest() {
  return useAuthStore((s) => s.user?.isGuest ?? true)
}

export function useIsAuthenticated() {
  return useAuthStore((s) => s.user != null && !s.user.isGuest)
}
