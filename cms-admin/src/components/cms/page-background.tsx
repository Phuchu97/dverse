import { useRouterState } from '@tanstack/react-router'
import {
  pageBackgroundSrc,
  resolvePageBackground,
} from '@/lib/page-backgrounds'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'

const POSITION: Record<ReturnType<typeof resolvePageBackground>, string> = {
  dashboard: 'object-right-top',
  contentProviders: 'object-right-bottom',
  series: 'object-right-center',
  chapters: 'object-left-center',
  appUsers: 'object-left-bottom',
  cmsUsers: 'object-right-top',
  roles: 'object-right-center',
}

export function PageBackground() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { resolvedTheme } = useTheme()
  const key = resolvePageBackground(pathname)

  if (resolvedTheme === 'light') {
    // Light: không dùng ảnh minh hoạ (tông lạnh đè giấy ấm gây loá).
    // Chỉ ambient rất nhẹ cùng tông lagoon/ember để nền không bị phẳng lì.
    return (
      <div
        aria-hidden
        className='pointer-events-none absolute inset-0 z-0 overflow-hidden'
      >
        <div className='absolute inset-0 bg-[radial-gradient(90%_70%_at_100%_0%,color-mix(in_srgb,var(--primary)_6%,transparent),transparent_62%)]' />
        <div className='absolute inset-0 bg-[radial-gradient(70%_55%_at_0%_100%,color-mix(in_srgb,#c2563a_4%,transparent),transparent_58%)]' />
      </div>
    )
  }

  return (
    <div
      aria-hidden
      className='pointer-events-none absolute inset-0 z-0 overflow-hidden'
    >
      <img
        key={key}
        src={pageBackgroundSrc(pathname)}
        alt=''
        className={cn(
          'absolute inset-0 h-full w-full object-cover opacity-[0.58] saturate-[0.95] transition-opacity duration-700',
          POSITION[key]
        )}
      />
      <div className='absolute inset-0 bg-gradient-to-br from-background/50 via-background/35 to-background/55' />
    </div>
  )
}
