import { useRouterState } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import {
  pageBackgroundOpacity,
  pageBackgroundScrim,
  pageBackgroundSrc,
  resolvePageBackground,
  type ThemeMode,
} from '@/lib/page-backgrounds'

const POSITION: Record<
  ReturnType<typeof resolvePageBackground>,
  string
> = {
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
  const theme: ThemeMode = resolvedTheme === 'light' ? 'light' : 'dark'
  const key = resolvePageBackground(pathname)
  const src = pageBackgroundSrc(pathname, theme)

  return (
    <div
      aria-hidden
      className='pointer-events-none absolute inset-0 z-0 overflow-hidden'
    >
      <img
        key={`${key}-${theme}`}
        src={src}
        alt=''
        className={cn(
          'absolute inset-0 h-full w-full object-cover transition-opacity duration-700',
          pageBackgroundOpacity(theme),
          POSITION[key]
        )}
      />
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br',
          pageBackgroundScrim(theme)
        )}
      />
    </div>
  )
}
