import { useAuthStore } from '@/stores/auth-store'

export function usePermission(code: string) {
  return useAuthStore((s) => s.auth.hasPermission(code))
}
