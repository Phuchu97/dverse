'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export function SeriesSynopsis({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const [truncated, setTruncated] = useState(false)
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || expanded) return

    const check = () => setTruncated(el.scrollHeight > el.clientHeight + 1)
    check()

    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, expanded])

  return (
    <div>
      <p
        ref={ref}
        className={cn(
          'text-sm leading-relaxed text-muted',
          !expanded && 'line-clamp-4 sm:line-clamp-3'
        )}
      >
        {text}
      </p>
      {truncated && !expanded && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
        >
          Xem thêm
        </button>
      )}
      {expanded && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="mt-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
        >
          Thu gọn
        </button>
      )}
    </div>
  )
}
