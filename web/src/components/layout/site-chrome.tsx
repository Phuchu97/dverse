'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  ChevronRight,
  Home,
  Library,
  Menu,
  Search,
  TrendingUp,
  User,
  X,
} from 'lucide-react'
import { GenreNavDropdown, GenreNavMobile } from '@/components/layout/genre-nav'
import { btnPillIcon, btnPrimaryPillHeader } from '@/lib/button-styles'
import { cn } from '@/lib/utils'
import { overlayModal } from '@/lib/overlays'
import { NAV_SHELL, SITE_FOOTER_ID } from '@/lib/layout'
import { focusPageSearchInput } from '@/lib/search'
import { useScrollHide } from '@/lib/hooks/use-scroll-hide'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { NotificationBell } from '@/components/layout/notification-bell'
import { ServiceLinksRow } from '@/components/layout/service-links-row'
import { useAuthStore } from '@/stores/auth-store'

const ICON_STROKE = 1.5

const NAV_LINKS = [
  { href: '/', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/thu-vien',
    label: 'Thư viện',
    shortLabel: 'Thư viện',
    icon: Library,
    match: (p: string) => p.startsWith('/thu-vien'),
  },
  {
    href: '/bang-xep-hang',
    label: 'Xếp hạng',
    shortLabel: 'Hạng',
    icon: TrendingUp,
    match: (p: string) => p.startsWith('/bang-xep-hang'),
  },
] as const

const BOTTOM_NAV_LINKS = [
  ...NAV_LINKS,
  {
    href: '/tim-kiem',
    label: 'Tìm kiếm',
    shortLabel: 'Tìm',
    icon: Search,
    match: (p: string) => p.startsWith('/tim-kiem'),
  },
  {
    href: '/tai-khoan',
    label: 'Tài khoản',
    shortLabel: 'Tôi',
    icon: User,
    match: (p: string) => p.startsWith('/tai-khoan'),
  },
] as const

function isReaderRoute(pathname: string) {
  return pathname.startsWith('/chuong/')
}

function isAuthRoute(pathname: string) {
  return (
    pathname.startsWith('/dang-nhap') ||
    pathname.startsWith('/dang-ky') ||
    pathname.startsWith('/quen-mat-khau')
  )
}

/** Main wrapper — chỉ chừa chỗ cho bottom nav khi nav thực sự hiển thị. */
export function SiteMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const hasBottomNav = !isReaderRoute(pathname) && !isAuthRoute(pathname)

  return (
    <main
      id="main-content"
      className={cn('flex flex-1 flex-col', hasBottomNav && 'pb-[5.5rem] lg:pb-0')}
    >
      {children}
    </main>
  )
}

function NavBrand() {
  return (
    <Link
      href="/"
      className="group flex h-12 shrink-0 items-center gap-2.5 transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:opacity-90 active:scale-[0.98]"
    >
      <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-foreground/[0.04] ring-1 ring-border/40">
        <Image
          src="/images/logo-dverse.jpeg"
          alt="DVERSE"
          width={28}
          height={28}
          className="rounded-md object-cover"
        />
      </span>
      <span className="hidden text-[0.9375rem] font-semibold tracking-tight sm:inline">
        DVERSE
      </span>
    </Link>
  )
}

function DesktopNavLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex">
      {NAV_LINKS.map(({ href, label, match, icon: Icon }) => {
        const active = match(pathname)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.8125rem] font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
              active ? 'text-foreground' : 'text-muted hover:text-foreground'
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-0 rounded-full transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                active
                  ? 'bg-foreground/[0.06] ring-1 ring-border/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                  : 'scale-95 opacity-0 group-hover:scale-100 group-hover:bg-foreground/[0.05] group-hover:opacity-100 group-hover:ring-1 group-hover:ring-border/30'
              )}
            />
            <Icon
              className={cn(
                'relative h-3.5 w-3.5 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                active
                  ? 'text-accent'
                  : 'text-muted group-hover:text-accent group-hover:-translate-y-px'
              )}
              strokeWidth={ICON_STROKE}
            />
            <span className="relative">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function ExpandableSearch({
  open,
  onOpenChange,
  className,
  delegateFocusToPage,
  onDelegateFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  className?: string
  /** Trên trang /tim-kiem: chỉ focus input trang, không mở ô tìm trên navbar */
  delegateFocusToPage?: boolean
  onDelegateFocus?: () => void
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')

  const openNavSearch = () => {
    if (delegateFocusToPage) {
      focusPageSearchInput()
      onDelegateFocus?.()
      return
    }
    setQuery('')
    onOpenChange(true)
  }

  useEffect(() => {
    if (!open || delegateFocusToPage) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 50)
    return () => window.clearTimeout(t)
  }, [open, delegateFocusToPage])

  useEffect(() => {
    if (!open || delegateFocusToPage) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onOpenChange, delegateFocusToPage])

  const submit = () => {
    const q = query.trim()
    if (q) router.push(`/tim-kiem?q=${encodeURIComponent(q)}`)
    else router.push('/tim-kiem')
    onOpenChange(false)
  }

  if (!open || delegateFocusToPage) {
    return (
      <button
        type="button"
        aria-label={delegateFocusToPage ? 'Focus ô tìm kiếm' : 'Mở tìm kiếm'}
        onClick={openNavSearch}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          'hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95]',
          className
        )}
      >
        <Search className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
      </button>
    )
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className={cn('nav-search-expand flex min-w-0 flex-1 items-center gap-1.5', className)}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-foreground/[0.05] py-1.5 pl-3 pr-2 ring-1 ring-border/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={ICON_STROKE} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm truyện, tác giả..."
          aria-label="Tìm truyện, tác giả"
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
        />
      </div>
      <button
        type="button"
        aria-label="Đóng tìm kiếm"
        onClick={() => onOpenChange(false)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95]"
      >
        <X className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
      </button>
    </form>
  )
}

function AuthAction() {
  const user = useAuthStore((s) => s.user)

  if (user?.isGuest) {
    return (
      <Link
        href="/dang-nhap"
        className={cn('group shrink-0 gap-1', btnPrimaryPillHeader)}
      >
        <span>Đăng nhập</span>
        <span className={btnPillIcon}>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
        </span>
      </Link>
    )
  }

  return (
    <Link
      href="/tai-khoan"
      className="group inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-sm font-medium ring-1 ring-border/45 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.97]"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/20">
        <User className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
      </span>
      <span className="max-w-[7rem] truncate">{user?.nickname ?? 'Tài khoản'}</span>
    </Link>
  )
}

function MobileMenu({
  open,
  onClose,
  pathname,
  searchOpen,
  onSearchOpenChange,
  delegateSearchFocus,
}: {
  open: boolean
  onClose: () => void
  pathname: string
  searchOpen: boolean
  onSearchOpenChange: (open: boolean) => void
  delegateSearchFocus?: boolean
}) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    onClose()
    onSearchOpenChange(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[60] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Menu điều hướng"
    >
      <button
        type="button"
        aria-label="Đóng menu"
        className={cn('overlay-enter absolute inset-0', overlayModal)}
        onClick={onClose}
      />

      <div ref={panelRef} className="relative flex min-h-dvh flex-col px-5 pb-8 pt-24">
        <div className="mx-auto w-full max-w-sm space-y-1">
          {BOTTOM_NAV_LINKS.map(({ href, label, icon: Icon, match }, index) => {
            const active = match(pathname)
            return (
              <Link
                key={href}
                href={href}
                style={{ animationDelay: `${80 + index * 55}ms` }}
                className={cn(
                  'nav-menu-reveal flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium transition-colors duration-300',
                  active
                    ? 'bg-accent/10 text-accent ring-1 ring-accent/20'
                    : 'text-foreground/90 hover:bg-foreground/[0.04]'
                )}
                onClick={onClose}
              >
                <Icon className="h-5 w-5" strokeWidth={ICON_STROKE} />
                {label}
              </Link>
            )
          })}
          <GenreNavMobile onNavigate={onClose} />
        </div>

        <div
          className="nav-menu-reveal mx-auto mt-8 flex w-full max-w-sm items-center gap-3"
          style={{ animationDelay: '380ms' }}
        >
          <ExpandableSearch
            open={delegateSearchFocus ? false : searchOpen}
            onOpenChange={onSearchOpenChange}
            delegateFocusToPage={delegateSearchFocus}
            onDelegateFocus={onClose}
            className="w-full max-w-none"
          />
          <ThemeToggle />
        </div>
      </div>
    </div>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [prevPathname, setPrevPathname] = useState(pathname)
  const scrollHidden = useScrollHide()

  // Đóng ô tìm kiếm khi đổi trang — derive lúc render, không dùng effect
  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setSearchOpen(false)
  }

  if (isAuthRoute(pathname)) return null

  const isReader = isReaderRoute(pathname)
  const isSearchPage = pathname.startsWith('/tim-kiem')
  const navSearchExpanded = searchOpen && !isSearchPage
  // Immersive reader: chrome tự ẩn khi cuộn xuống, hiện lại khi cuộn lên
  const immersiveHidden = isReader && scrollHidden && !menuOpen

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-btn-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-btn-primary-fg"
      >
        Bỏ qua tới nội dung
      </a>

      <header
        className={cn(
          'pointer-events-none fixed inset-x-0 top-0 z-50 pt-3 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
          immersiveHidden && '-translate-y-full'
        )}
      >
        <div className={cn(NAV_SHELL, 'pointer-events-auto')}>
          <div className="flex items-center gap-3 sm:gap-4">
            <NavBrand />

            <div className="min-w-0 flex-1 rounded-full bg-foreground/[0.03] p-1 ring-1 ring-border/40 shadow-soft">
              <div className="flex h-12 items-center gap-2 rounded-full bg-card/70 px-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl sm:gap-3 sm:px-3">
                {!navSearchExpanded && (
                  <>
                    <DesktopNavLinks pathname={pathname} />
                    <GenreNavDropdown />
                  </>
                )}

                <div
                  className={cn(
                    'flex min-w-0 items-center gap-1.5 sm:gap-2',
                    navSearchExpanded ? 'flex-1' : 'ml-auto'
                  )}
                >
                <ExpandableSearch
                  open={navSearchExpanded}
                  onOpenChange={setSearchOpen}
                  delegateFocusToPage={isSearchPage}
                  onDelegateFocus={() => setMenuOpen(false)}
                  className={cn(navSearchExpanded && 'flex-1')}
                />

                <ThemeToggle className="hidden lg:flex" />

                {!navSearchExpanded && <NotificationBell />}

                <AuthAction />

                {!navSearchExpanded && (
                  <button
                    type="button"
                    aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((v) => !v)}
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95] lg:hidden"
                  >
                    <Menu
                      className={cn(
                        'absolute h-4 w-4 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        menuOpen ? 'scale-75 opacity-0 rotate-90' : 'scale-100 opacity-100 rotate-0'
                      )}
                      strokeWidth={ICON_STROKE}
                    />
                    <X
                      className={cn(
                        'absolute h-4 w-4 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                        menuOpen ? 'scale-100 opacity-100 rotate-0' : 'scale-75 opacity-0 -rotate-90'
                      )}
                      strokeWidth={ICON_STROKE}
                    />
                  </button>
                )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pathname={pathname}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
        delegateSearchFocus={isSearchPage}
      />

      <div className="h-[4.25rem] shrink-0" aria-hidden />
    </>
  )
}

export function MobileBottomNav() {
  const pathname = usePathname()

  if (isReaderRoute(pathname) || isAuthRoute(pathname)) return null

  return (
    <nav
      aria-label="Điều hướng dưới"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className={cn(NAV_SHELL, 'pointer-events-auto')}>
        <div className="rounded-full bg-foreground/[0.03] p-1 ring-1 ring-border/40 shadow-soft">
          <div className="flex h-[3.75rem] items-stretch justify-around rounded-full bg-card/78 px-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-xl">
            {BOTTOM_NAV_LINKS.map(({ href, shortLabel, icon: Icon, match }) => {
              const active = match(pathname)
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[0.625rem] font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.94]',
                    active ? 'text-accent' : 'text-muted hover:text-foreground/80'
                  )}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute inset-x-1 inset-y-1 rounded-full bg-accent/10 ring-1 ring-accent/15"
                    />
                  )}
                  <Icon className="relative h-[1.125rem] w-[1.125rem]" strokeWidth={ICON_STROKE} />
                  <span className="relative leading-none">{shortLabel}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}

export function SiteFooter() {
  const pathname = usePathname()

  // Reader + auth: footer ẩn để tập trung nội dung
  if (isReaderRoute(pathname) || isAuthRoute(pathname)) return null

  return (
    <footer
      id={SITE_FOOTER_ID}
      className="mt-auto border-t border-border/40 bg-background/40 backdrop-blur-md"
    >
      <div
        className={cn(
          NAV_SHELL,
          'flex flex-col gap-5 py-10 sm:flex-row sm:items-center sm:justify-between'
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 ring-1 ring-accent/15">
            <BookOpen className="h-4 w-4 text-accent" strokeWidth={ICON_STROKE} />
          </span>
          <span className="max-w-xs text-sm leading-relaxed text-muted">
            Đọc truyện tranh, webtoon và tiểu thuyết trên DVERSE
          </span>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <Link href="/dieu-khoan" className="transition-colors duration-300 hover:text-foreground">
              Điều khoản
            </Link>
            <Link href="/chinh-sach" className="transition-colors duration-300 hover:text-foreground">
              Chính sách
            </Link>
            <Link href="/faq" className="transition-colors duration-300 hover:text-foreground">
              FAQ
            </Link>
            <Link href="/lien-he" className="transition-colors duration-300 hover:text-foreground">
              Liên hệ
            </Link>
          </div>
          <ServiceLinksRow />
        </div>
      </div>
    </footer>
  )
}
