'use client'

import { useQuery } from '@tanstack/react-query'
import { Wrench } from 'lucide-react'
import { appApi } from '@/lib/api/app'

/**
 * Chặn toàn bộ web khi bật chế độ bảo trì trong CMS (app_settings).
 * CMS admin là app riêng nên không bị ảnh hưởng.
 */
export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { data: config } = useQuery({
    queryKey: ['app-config'],
    queryFn: () => appApi.getAppConfig(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  })

  if (!config?.maintenanceMode) return children

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 ring-1 ring-accent/20">
        <Wrench className="h-7 w-7 text-accent" strokeWidth={1.5} />
      </span>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Hệ thống đang bảo trì
        </h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
          {config.maintenanceMessage ||
            'DVERSE đang được nâng cấp để phục vụ bạn tốt hơn. Vui lòng quay lại sau ít phút.'}
        </p>
      </div>
    </div>
  )
}
