import { useAuthStore } from '@/stores/auth-store'
import {
  hasAnyPermission,
  hasPermission,
  userHasAnyPermission,
  userHasPermission,
} from '@/lib/permissions'

export function usePermission(code: string) {
  return useAuthStore((s) =>
    hasPermission(s.auth.user?.permissions ?? [], code)
  )
}

export function useAnyPermission(codes: string[]) {
  return useAuthStore((s) =>
    hasAnyPermission(s.auth.user?.permissions ?? [], codes)
  )
}

export { userHasPermission, userHasAnyPermission }
