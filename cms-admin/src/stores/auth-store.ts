import { create } from 'zustand'
import type { CmsAuthUser } from '@/lib/api/cms-auth'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'
import { hasPermission } from '@/lib/permissions'

const ACCESS_TOKEN = 'dverse_cms_token'

interface AuthState {
  auth: {
    user: CmsAuthUser | null
    setUser: (user: CmsAuthUser | null) => void
    accessToken: string
    setAccessToken: (accessToken: string) => void
    resetAccessToken: () => void
    reset: () => void
    hasPermission: (code: string) => boolean
  }
}

export const useAuthStore = create<AuthState>()((set, get) => {
  const cookieState = getCookie(ACCESS_TOKEN)
  let initToken = ''
  if (cookieState) {
    try {
      const parsed = JSON.parse(cookieState)
      initToken = typeof parsed === 'string' ? parsed : ''
    } catch {
      initToken = ''
    }
  }
  return {
    auth: {
      user: null,
      setUser: (user) =>
        set((state) => ({ ...state, auth: { ...state.auth, user } })),
      accessToken: initToken,
      setAccessToken: (accessToken) =>
        set((state) => {
          setCookie(ACCESS_TOKEN, JSON.stringify(accessToken))
          return { ...state, auth: { ...state.auth, accessToken } }
        }),
      resetAccessToken: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          return { ...state, auth: { ...state.auth, accessToken: '' } }
        }),
      reset: () =>
        set((state) => {
          removeCookie(ACCESS_TOKEN)
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: '' },
          }
        }),
      hasPermission: (code: string) => {
        const perms = get().auth.user?.permissions ?? []
        return hasPermission(perms, code)
      },
    },
  }
})
