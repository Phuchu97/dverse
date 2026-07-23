'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Clock, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { focusPageSearchInput } from '@/lib/search'

const ICON_STROKE = 1.5
const CLOSE_MS = 220
const HISTORY_KEY = 'dverse-search-history'

function loadHistory(): string[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
  } catch {
    return []
  }
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  className?: string
  delegateFocusToPage?: boolean
  onDelegateFocus?: () => void
  /** Panel full-width trong mobile menu */
  variant?: 'navbar' | 'menu'
}

export function NavSearchDropdown({
  open,
  onOpenChange,
  className,
  delegateFocusToPage,
  onDelegateFocus,
  variant = 'navbar',
}: Props) {
  const router = useRouter()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const closeTimer = useRef<number | null>(null)
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed')

  useEffect(() => {
    if (open) {
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      setPhase('open')
      setHistory(loadHistory())
      return
    }
    setPhase((current) => {
      if (current === 'closed' || current === 'closing') return current
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      closeTimer.current = window.setTimeout(() => setPhase('closed'), CLOSE_MS)
      return 'closing'
    })
  }, [open])

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'open' || delegateFocusToPage) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 60)
    return () => window.clearTimeout(t)
  }, [phase, delegateFocusToPage])

  useEffect(() => {
    if (phase !== 'open' || delegateFocusToPage) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [phase, onOpenChange, delegateFocusToPage])

  useEffect(() => {
    if (phase !== 'open' || delegateFocusToPage) return
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onOpenChange(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [phase, onOpenChange, delegateFocusToPage])

  const visible = phase !== 'closed'

  const openSearch = () => {
    if (delegateFocusToPage) {
      focusPageSearchInput()
      onDelegateFocus?.()
      return
    }
    setQuery('')
    onOpenChange(true)
  }

  const navigate = (q: string) => {
    const trimmed = q.trim()
    if (trimmed) router.push(`/tim-kiem?q=${encodeURIComponent(trimmed)}`)
    else router.push('/tim-kiem')
    onOpenChange(false)
  }

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault()
    navigate(query)
  }

  if (variant === 'menu') {
    return (
      <div ref={rootRef} className={cn('w-full', className)}>
        <button
          type="button"
          onClick={() => {
            if (delegateFocusToPage) {
              focusPageSearchInput()
              onDelegateFocus?.()
              return
            }
            onOpenChange(!open)
          }}
          aria-expanded={open}
          className="flex w-full items-center gap-3 rounded-2xl bg-foreground/[0.04] px-4 py-3.5 text-left ring-1 ring-border/40 transition-colors duration-300 hover:bg-foreground/[0.06] active:scale-[0.99]"
        >
          <Search className="h-5 w-5 text-muted" strokeWidth={ICON_STROKE} />
          <span className="text-sm text-muted">Tìm truyện, tác giả...</span>
        </button>

        <div
          className={cn(
            'grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            open ? 'mt-3 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
          )}
        >
          <div className="overflow-hidden">
            <SearchPanel
              query={query}
              onQueryChange={setQuery}
              inputRef={inputRef}
              onSubmit={submit}
              onClose={() => onOpenChange(false)}
              history={history}
              onPickHistory={navigate}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={delegateFocusToPage ? 'Focus ô tìm kiếm' : 'Mở tìm kiếm'}
        aria-expanded={open}
        onClick={openSearch}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          'hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95]',
          open && 'bg-foreground/[0.06] ring-accent/30'
        )}
      >
        <Search className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
      </button>

      {visible && !delegateFocusToPage && (
        <div
          className={cn(
            'absolute right-0 top-[calc(100%+0.625rem)] z-50 w-[min(22rem,calc(100vw-2rem))]',
            phase === 'open' ? 'search-panel-enter' : 'search-panel-exit'
          )}
        >
          <SearchPanel
            query={query}
            onQueryChange={setQuery}
            inputRef={inputRef}
            onSubmit={submit}
            onClose={() => onOpenChange(false)}
            history={history}
            onPickHistory={navigate}
          />
        </div>
      )}
    </div>
  )
}

function SearchPanel({
  query,
  onQueryChange,
  inputRef,
  onSubmit,
  onClose,
  history,
  onPickHistory,
}: {
  query: string
  onQueryChange: (value: string) => void
  inputRef: React.RefObject<HTMLInputElement | null>
  onSubmit: (e?: React.FormEvent) => void
  onClose: () => void
  history: string[]
  onPickHistory: (q: string) => void
}) {
  return (
    <div className="rounded-2xl bg-foreground/[0.03] p-1 ring-1 ring-border/45 shadow-lift">
      <div className="overflow-hidden rounded-[calc(var(--radius-2xl)-0.25rem)] bg-card/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
        <form onSubmit={onSubmit} className="border-b border-border/40 p-3">
          <div className="flex items-center gap-2 rounded-xl bg-foreground/[0.04] py-2 pl-3 pr-2 ring-1 ring-border/40">
            <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={ICON_STROKE} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Tìm truyện, tác giả..."
              aria-label="Tìm truyện, tác giả"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
            />
            <button
              type="button"
              aria-label="Đóng tìm kiếm"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 hover:bg-foreground/[0.06] active:scale-[0.96]"
            >
              <X className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </form>

        <div className="p-2">
          {history.length > 0 ? (
            <>
              <p className="px-2 pb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                Gần đây
              </p>
              <ul className="space-y-0.5">
                {history.slice(0, 5).map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => onPickHistory(item)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-foreground/90 transition-colors duration-200 hover:bg-foreground/[0.04] active:scale-[0.99]"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={ICON_STROKE} />
                      <span className="truncate">{item}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="px-2 py-3 text-xs leading-relaxed text-muted">
              Nhập tên truyện hoặc tác giả, nhấn Enter để tìm.
            </p>
          )}

          <Link
            href="/tim-kiem"
            onClick={onClose}
            className="mt-1 block rounded-lg px-2.5 py-2 text-center text-xs font-medium text-accent transition-colors duration-200 hover:bg-accent/10"
          >
            Mở trang tìm kiếm nâng cao
          </Link>
        </div>
      </div>
    </div>
  )
}
