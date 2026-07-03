'use client'

import { useEffect, useRef, useState } from 'react'

/** Hide chrome when scrolling down; show when scrolling up or near bottom. */
export function useScrollHide(threshold = 60) {
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      const nearBottom = max - y < 120
      if (y < threshold || nearBottom || y < lastY.current) {
        setHidden(false)
      } else if (y - lastY.current > 8) {
        setHidden(true)
      }
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  return hidden
}
