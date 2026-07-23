'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  ChevronDown,
  ScrollText,
  Tags,
  LayoutGrid,
} from 'lucide-react'
import { appApi } from '@/lib/api/app'
import type { Genre } from '@/lib/api/types'
import { cn } from '@/lib/utils'

const ICON_STROKE = 1.5
const CLOSE_MS = 220

const FORMAT_ITEMS = [
  {
    id: 'manga',
    label: 'Manga / Truyện tranh',
    desc: 'Ảnh trang — đọc dọc hoặc ngang',
    icon: BookOpen,
  },
  {
    id: 'light_novel',
    label: 'Light Novel / Tiểu thuyết',
    desc: 'Nội dung text cho mỗi chapter',
    icon: ScrollText,
  },
] as const

function useGenres() {
  return useQuery({
    queryKey: ['genres'],
    queryFn: () => appApi.listGenres(),
    staleTime: 5 * 60 * 1000,
  })
}

function normalizeBrowseFormat(format: string | null) {
  if (!format) return null
  if (format === 'comic' || format === 'webtoon') return 'manga'
  if (format === 'text' || format === 'novel') return 'light_novel'
  return format
}

function useBrowseSelection() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const onBrowse = pathname.startsWith('/tim-kiem')
  return {
    activeFormat: onBrowse ? normalizeBrowseFormat(searchParams.get('format')) : null,
    activeGenreId: onBrowse ? searchParams.get('genreId') : null,
  }
}

function FormatRow({
  item,
  selected,
  onSelect,
  index,
  variant = 'desktop',
}: {
  item: (typeof FORMAT_ITEMS)[number]
  selected: boolean
  onSelect?: () => void
  index: number
  variant?: 'desktop' | 'mobile'
}) {
  const Icon = item.icon

  const className = cn(
    'genre-item-enter group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors duration-200',
    selected
      ? 'bg-foreground/[0.07] ring-1 ring-border/50'
      : 'hover:bg-foreground/[0.04]',
    variant === 'mobile' && 'px-3'
  )

  const content = (
    <>
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors duration-200',
          selected
            ? 'bg-btn-primary text-btn-primary-fg ring-transparent'
            : 'bg-card text-accent ring-border/45 group-hover:ring-accent/25'
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={ICON_STROKE} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">{item.label}</span>
        <span className="block truncate text-[11px] text-muted">{item.desc}</span>
      </span>
    </>
  )

  if (variant === 'mobile') {
    return (
      <Link
        href={`/tim-kiem?format=${item.id}`}
        onClick={() => onSelect?.()}
        className={className}
        style={{ animationDelay: `${index * 35}ms` }}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect?.()}
      className={className}
      style={{ animationDelay: `${index * 35}ms` }}
    >
      {content}
    </button>
  )
}

function GenreRow({
  genre,
  selected,
  onSelect,
  index,
  variant = 'desktop',
}: {
  genre: Genre
  selected: boolean
  onSelect?: () => void
  index: number
  variant?: 'desktop' | 'mobile'
}) {
  const className = cn(
    'genre-item-enter flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition-colors duration-200',
    selected
      ? 'bg-foreground/[0.07] font-medium text-foreground ring-1 ring-border/40'
      : 'text-foreground hover:bg-foreground/[0.05]',
    variant === 'mobile' && 'rounded-xl py-2.5'
  )

  if (variant === 'mobile') {
    return (
      <Link
        href={`/tim-kiem?genreId=${encodeURIComponent(genre.id)}`}
        onClick={() => onSelect?.()}
        className={className}
        style={{ animationDelay: `${index * 28}ms` }}
      >
        {genre.name}
      </Link>
    )
  }

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect?.()}
      className={className}
      style={{ animationDelay: `${index * 28}ms` }}
    >
      {genre.name}
    </button>
  )
}

function FormatMenuPanel({
  activeFormat,
  onPick,
  variant = 'desktop',
}: {
  activeFormat: string | null
  onPick: (href: string) => void
  variant?: 'desktop' | 'mobile'
}) {
  const afterNavigate = () => onPick('')

  return (
    <div className={cn(variant === 'desktop' ? 'p-1' : 'space-y-1 py-1')}>
      <div className="space-y-0.5 px-1">
        {FORMAT_ITEMS.map((item, i) => (
          <FormatRow
            key={item.id}
            item={item}
            index={i}
            variant={variant}
            selected={activeFormat === item.id}
            onSelect={() =>
              variant === 'desktop'
                ? onPick(`/tim-kiem?format=${item.id}`)
                : afterNavigate()
            }
          />
        ))}
      </div>
    </div>
  )
}

function GenreMenuPanel({
  genres,
  loading,
  activeGenreId,
  onPick,
  variant = 'desktop',
}: {
  genres: Genre[]
  loading: boolean
  activeGenreId: string | null
  onPick: (href: string) => void
  variant?: 'desktop' | 'mobile'
}) {
  const afterNavigate = () => onPick('')

  return (
    <div className={cn(variant === 'desktop' ? 'p-1' : 'space-y-1 py-1')}>
      <div
        className={cn(
          'space-y-0.5 px-1',
          variant === 'desktop' && 'max-h-60 overflow-y-auto scrollbar-thin'
        )}
      >
        {loading && <p className="px-3 py-2 text-xs text-muted">Đang tải...</p>}
        {!loading && genres.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted">Chưa có thể loại</p>
        )}
        {genres.map((genre, i) => (
          <GenreRow
            key={genre.id}
            genre={genre}
            index={i}
            variant={variant}
            selected={activeGenreId === genre.id}
            onSelect={() =>
              variant === 'desktop'
                ? onPick(`/tim-kiem?genreId=${encodeURIComponent(genre.id)}`)
                : afterNavigate()
            }
          />
        ))}
      </div>
    </div>
  )
}

function NavDropdownShell({
  label,
  icon: Icon,
  active,
  open,
  onToggle,
  children,
  ariaLabel,
  className,
}: {
  label: string
  icon: typeof Tags
  active: boolean
  open: boolean
  onToggle: () => void
  children: React.ReactNode
  ariaLabel: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<'closed' | 'open' | 'closing'>('closed')
  const closeTimer = useRef<number | null>(null)

  useEffect(() => {
    if (open) {
      if (closeTimer.current) window.clearTimeout(closeTimer.current)
      setPhase('open')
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
    if (phase !== 'open') return
    const onPointerDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onToggle()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggle()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [phase, onToggle])

  const visible = phase !== 'closed'

  return (
    <div ref={ref} className={cn('relative hidden lg:block', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={onToggle}
        className={cn(
          'group relative flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.8125rem] font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
          active || open ? 'text-foreground' : 'text-muted hover:text-foreground'
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 rounded-full transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            active || open
              ? 'bg-foreground/[0.06] ring-1 ring-border/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
              : 'scale-95 opacity-0 group-hover:scale-100 group-hover:bg-foreground/[0.05] group-hover:opacity-100 group-hover:ring-1 group-hover:ring-border/30'
          )}
        />
        <Icon
          className={cn(
            'relative h-3.5 w-3.5 shrink-0 transition-all duration-300',
            active || open ? 'text-accent' : 'text-muted group-hover:text-accent'
          )}
          strokeWidth={ICON_STROKE}
        />
        <span className="relative">{label}</span>
        <ChevronDown
          className={cn(
            'relative h-3 w-3 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            open && 'rotate-180',
            active || open ? 'text-accent' : 'text-muted'
          )}
          strokeWidth={ICON_STROKE}
        />
      </button>

      {visible && (
        <div
          className={cn(
            'absolute left-0 top-[calc(100%+0.625rem)] z-50 w-[17.5rem]',
            phase === 'open' ? 'genre-dropdown-enter' : 'genre-dropdown-exit'
          )}
        >
          <div className="rounded-2xl bg-foreground/[0.03] p-1 ring-1 ring-border/45 shadow-lift">
            <div
              role="listbox"
              aria-label={ariaLabel}
              className="overflow-hidden rounded-[calc(var(--radius-2xl)-0.25rem)] bg-card/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl"
            >
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Desktop — dropdown định dạng */
export function FormatNavDropdown() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { activeFormat } = useBrowseSelection()

  const pick = (href: string) => {
    if (href) router.push(href)
    setOpen(false)
  }

  return (
    <NavDropdownShell
      label="Định dạng"
      icon={LayoutGrid}
      active={Boolean(activeFormat)}
      open={open}
      onToggle={() => setOpen((v) => !v)}
      ariaLabel="Chọn định dạng nội dung"
    >
      <FormatMenuPanel activeFormat={activeFormat} onPick={pick} />
    </NavDropdownShell>
  )
}

/** Desktop — dropdown thể loại */
export function GenreNavDropdown() {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const { activeGenreId } = useBrowseSelection()
  const { data: genres = [], isLoading } = useGenres()

  const pick = (href: string) => {
    if (href) router.push(href)
    setOpen(false)
  }

  return (
    <NavDropdownShell
      label="Thể loại"
      icon={Tags}
      active={Boolean(activeGenreId)}
      open={open}
      onToggle={() => setOpen((v) => !v)}
      ariaLabel="Chọn thể loại"
    >
      <GenreMenuPanel
        genres={genres}
        loading={isLoading}
        activeGenreId={activeGenreId}
        onPick={pick}
      />
    </NavDropdownShell>
  )
}

function MobileAccordion({
  label,
  icon: Icon,
  active,
  children,
  delayMs,
}: {
  label: string
  icon: typeof Tags
  active: boolean
  children: React.ReactNode
  delayMs: string
}) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="nav-menu-reveal space-y-1" style={{ animationDelay: delayMs }}>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className={cn(
          'flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          active
            ? 'bg-accent/12 text-accent ring-1 ring-accent/25'
            : 'text-foreground hover:bg-foreground/[0.05]'
        )}
      >
        <span className="flex items-center gap-3">
          <Icon className="h-5 w-5" strokeWidth={ICON_STROKE} />
          {label}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            expanded && 'rotate-180'
          )}
          strokeWidth={ICON_STROKE}
        />
      </button>

      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="ml-1 rounded-2xl bg-foreground/[0.04] p-1 ring-1 ring-border/45">
            <div className="rounded-[calc(var(--radius-2xl)-0.25rem)] bg-card px-1">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Mobile menu — accordion định dạng */
export function FormatNavMobile({ onNavigate }: { onNavigate?: () => void }) {
  const { activeFormat } = useBrowseSelection()

  return (
    <MobileAccordion
      label="Định dạng"
      icon={LayoutGrid}
      active={Boolean(activeFormat)}
      delayMs="300ms"
    >
      <FormatMenuPanel
        activeFormat={activeFormat}
        onPick={() => onNavigate?.()}
        variant="mobile"
      />
    </MobileAccordion>
  )
}

/** Mobile menu — accordion thể loại */
export function GenreNavMobile({ onNavigate }: { onNavigate?: () => void }) {
  const { activeGenreId } = useBrowseSelection()
  const { data: genres = [], isLoading } = useGenres()

  return (
    <MobileAccordion
      label="Thể loại"
      icon={Tags}
      active={Boolean(activeGenreId)}
      delayMs="360ms"
    >
      <GenreMenuPanel
        genres={genres}
        loading={isLoading}
        activeGenreId={activeGenreId}
        onPick={() => onNavigate?.()}
        variant="mobile"
      />
    </MobileAccordion>
  )
}
