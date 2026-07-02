import { useEffect, useRef } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { animateEntrance } from './presets'

type PageTransitionProps = {
  children: React.ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  const ref = useRef<HTMLDivElement>(null)
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    animateEntrance(ref.current)
  }, [pathname])

  return (
    <div ref={ref} className='flex min-h-0 flex-1 flex-col'>
      {children}
    </div>
  )
}
