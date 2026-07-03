'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  pageBackgroundOpacity,
  pageBackgroundPosition,
  pageBackgroundScrim,
  pageBackgroundSrc,
  resolvePageBackground,
} from '@/lib/page-backgrounds'

export function PageBackground() {
  const pathname = usePathname()
  const key = resolvePageBackground(pathname)
  const src = pageBackgroundSrc(pathname)

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Image
        key={key}
        src={src}
        alt=""
        fill
        priority={key === 'home'}
        sizes="100vw"
        className={cn(
          'object-cover saturate-[0.92] transition-opacity duration-700',
          pageBackgroundOpacity(key),
          pageBackgroundPosition(key)
        )}
      />
      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-br',
          pageBackgroundScrim(key)
        )}
      />
    </div>
  )
}
