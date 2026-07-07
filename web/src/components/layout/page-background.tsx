'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { cn } from '@/lib/utils'
import {
  pageBackgroundOpacity,
  pageBackgroundPosition,
  pageBackgroundScrim,
  pageBackgroundSrc,
  resolvePageBackground,
  type ThemeMode,
} from '@/lib/page-backgrounds'

function isAuthRoute(pathname: string) {
  return (
    pathname.startsWith('/dang-nhap') ||
    pathname.startsWith('/dang-ky') ||
    pathname.startsWith('/quen-mat-khau')
  )
}

export function PageBackground() {
  const pathname = usePathname()
  const hydrated = useHydrated()
  const { resolvedTheme } = useTheme()
  const theme: ThemeMode = hydrated && resolvedTheme === 'light' ? 'light' : 'dark'

  if (isAuthRoute(pathname)) return null

  const key = resolvePageBackground(pathname)
  const src = pageBackgroundSrc(pathname, theme)

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Image
        key={`${key}-${theme}`}
        src={src}
        alt=""
        fill
        priority={key === 'home'}
        sizes="100vw"
        className={cn(
          'object-cover transition-opacity duration-700',
          pageBackgroundOpacity(key, theme),
          pageBackgroundPosition(key)
        )}
      />
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br',
          pageBackgroundScrim(key, theme)
        )}
      />
    </div>
  )
}
