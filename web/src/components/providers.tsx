'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from 'next-themes'
import { useEffect, useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { OAuthScripts } from '@/components/auth/oauth-provider'
import { PushNotificationsManager } from '@/components/push-notifications-manager'
import { MaintenanceGate } from '@/components/maintenance-gate'
import { Skeleton, SeriesGridSkeleton } from '@/components/ui/skeleton'
import { NAV_SHELL, CONTENT_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'

/** Skeleton chrome khi bootstrap auth — giữ bố cục header + nội dung, không trắng-xoay. */
function BootSkeleton() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="border-b border-border/25">
        <div className={cn(NAV_SHELL, 'flex h-14 items-center gap-4')}>
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="hidden h-4 w-20 sm:block" />
          <div className="ml-auto flex items-center gap-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>
      <div className={cn(CONTENT_SHELL, 'space-y-8 py-8')}>
        <div className="space-y-3">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="aspect-[21/9] min-h-[160px] w-full rounded-2xl" />
        <SeriesGridSkeleton count={4} />
      </div>
    </div>
  )
}

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const init = useAuthStore((s) => s.init)
  const isInitialized = useAuthStore((s) => s.isInitialized)

  useEffect(() => {
    init()
  }, [init])

  if (!isInitialized) {
    return <BootSkeleton />
  }

  return children
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
        <OAuthScripts />
        <PushNotificationsManager />
        <AuthInitializer>
          <MaintenanceGate>{children}</MaintenanceGate>
        </AuthInitializer>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
