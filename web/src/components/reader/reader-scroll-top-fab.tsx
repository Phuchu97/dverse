'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Nút về đầu chương — FAB nổi bên phải, tách khỏi bottom bar.
 *
 * Để rời ra vì đây là thao tác "nhảy xa", khác hẳn nhóm điều hướng chương ở
 * bottom bar; nhét chung làm bar chật và nút nào cũng bé. Chỉ hiện khi đã cuộn
 * đủ sâu để nút có nghĩa.
 */
export function ReaderScrollTopFab({ hidden = false }: { hidden?: boolean }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > window.innerHeight * 0.8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      type='button'
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label='Về đầu chương'
      className={cn(
        'fixed bottom-20 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-full',
        'bg-accent text-on-accent shadow-lift ring-1 ring-accent/40',
        'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'hover:bg-accent-hover active:scale-[0.94]',
        show && !hidden
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-2 opacity-0'
      )}
    >
      <ArrowUp className='h-5 w-5' strokeWidth={2} />
    </button>
  )
}
