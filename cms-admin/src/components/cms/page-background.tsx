import { useRouterState } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { pageBackgroundSrc, resolvePageBackground } from '@/lib/page-backgrounds'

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
  const key = resolvePageBackground(pathname)
  const src = pageBackgroundSrc(pathname)

  return (
    <div
      aria-hidden
      className='pointer-events-none absolute inset-0 z-0 overflow-hidden'
    >
      <img
        key={key}
        src={src}
        alt=''
        className={cn(
          'absolute inset-0 h-full w-full object-cover opacity-[0.45] saturate-[0.95] transition-opacity duration-700 dark:opacity-[0.58]',
          POSITION[key]
        )}
      />
      <div className='absolute inset-0 bg-gradient-to-br from-background/50 via-background/35 to-background/55' />
    </div>
  )
}
