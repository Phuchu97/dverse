import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { cmsAuthApi } from '@/lib/api/cms-auth'
import { canAccessRoute } from '@/lib/permissions'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const { auth } = useAuthStore.getState()
    if (!auth.accessToken) {
      throw redirect({ to: '/sign-in' })
    }
    if (!auth.user) {
      try {
        const { data } = await cmsAuthApi.me()
        auth.setUser(data)
      } catch {
        auth.reset()
        throw redirect({ to: '/sign-in' })
      }
    }

    const permissions = useAuthStore.getState().auth.user?.permissions ?? []
    if (!canAccessRoute(location.pathname, permissions)) {
      throw redirect({ to: '/errors/forbidden' })
    }
  },
  component: AuthenticatedLayout,
})
