'use client'

import { useEffect, useState } from 'react'

import { SITE_FOOTER_ID } from '@/lib/layout'

const FOOTER_GAP_PX = 12

/**
 * Lifts fixed bottom UI above the site footer when it enters the viewport.
 * Returns extra bottom offset in pixels (includes gap above footer).
 */
export function useFooterLift() {
  const [lift, setLift] = useState(0)

  useEffect(() => {
    const footer = document.getElementById(SITE_FOOTER_ID)
    if (!footer) return

    const update = () => {
      const { top } = footer.getBoundingClientRect()
      const overlap = window.innerHeight - top
      setLift(overlap > 0 ? overlap + FOOTER_GAP_PX : 0)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)

    const observer = new ResizeObserver(update)
    observer.observe(footer)

    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer.disconnect()
    }
  }, [])

  return lift
}
