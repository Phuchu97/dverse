'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { animateEntrance } from '@/lib/gsap/presets'

type PageTransitionProps = {
  children: React.ReactNode
  className?: string
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    animateEntrance(ref.current)
  }, [pathname])

  return (
    <div ref={ref} className={cn('flex min-h-0 flex-1 flex-col', className)}>
      {children}
    </div>
  )
}
