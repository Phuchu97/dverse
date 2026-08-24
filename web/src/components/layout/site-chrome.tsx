'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  ChevronRight,
  Home,
  Library,
  LogOut,
  Menu,
  ScrollText,
  Search,
  Trophy,
  User,
  X,
} from 'lucide-react'
import { GenreNavDropdown, GenreNavMobile } from '@/components/layout/genre-nav'
import { NavSearchDropdown } from '@/components/layout/nav-search-dropdown'
import { btnPillIcon, btnPrimaryPillHeader } from '@/lib/button-styles'
import { cn } from '@/lib/utils'
import { overlayMobileMenuBackdrop, overlayMobileMenuPanel } from '@/lib/overlays'
import { NAV_SHELL } from '@/lib/layout'
import { useScrollHide } from '@/lib/hooks/use-scroll-hide'
import { ThemeToggle, ThemeSwitch } from '@/components/ui/theme-toggle'
import { NotificationBell } from '@/components/layout/notification-bell'
import { useAuthStore, useIsGuest } from '@/stores/auth-store'

export { SiteFooter } from '@/components/layout/site-footer'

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
    icon: Trophy,
    match: (p: string) => p.startsWith('/bang-xep-hang'),
  },
] as const

const FORMAT_NAV_LINKS = [
  {
    href: '/tim-kiem?format=manga',
    label: 'Manga',
    icon: BookOpen,
    format: 'manga',
  },
  {
    href: '/tim-kiem?format=light_novel',
    label: 'Light Novel',
    icon: ScrollText,
    format: 'light_novel',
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

function NavBrand({ compact }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="group flex shrink-0 items-center transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:opacity-90 active:scale-[0.98]"
    >
      <span
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-xl bg-foreground/[0.04] ring-1 ring-border/40 transition-transform duration-300 group-hover:ring-accent/20',
          compact ? 'h-10 w-10' : 'h-11 w-11 sm:h-12 sm:w-12'
        )}
      >
        <Image
          src="/images/logo-dverse.jpeg"
          alt="DVERSE"
          width={compact ? 40 : 48}
          height={compact ? 40 : 48}
          className="h-full w-full object-cover"
        />
      </span>
    </Link>
  )
}

function normalizeBrowseFormat(format: string | null) {
  if (!format) return null
  if (format === 'comic' || format === 'webtoon') return 'manga'
  if (format === 'text' || format === 'novel') return 'light_novel'
  return format
}

function NavPillLink({
  href,
  label,
  active,
  icon: Icon,
}: {
  href: string
  label: string
  active: boolean
  icon: typeof Home
}) {
  return (
    <Link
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
}

function DesktopNavLinks({ pathname }: { pathname: string }) {
  const searchParams = useSearchParams()
  const activeFormat = pathname.startsWith('/tim-kiem')
    ? normalizeBrowseFormat(searchParams.get('format'))
    : null

  return (
    <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex">
      {NAV_LINKS.map(({ href, label, match, icon: Icon }) => (
        <NavPillLink
          key={href}
          href={href}
          label={label}
          active={match(pathname)}
          icon={Icon}
        />
      ))}
      {FORMAT_NAV_LINKS.map(({ href, label, icon: Icon, format }) => (
        <NavPillLink
          key={href}
          href={href}
          label={label}
          active={activeFormat === format}
          icon={Icon}
        />
      ))}
    </nav>
  )
}

function MobileMenu({
  open,
  onClose,
  pathname,
}: {
  open: boolean
  onClose: () => void
  pathname: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const panelRef = useRef<HTMLDivElement>(null)
  const logout = useAuthStore((s) => s.logout)
  const isGuest = useIsGuest()
  const activeFormat = pathname.startsWith('/tim-kiem')
    ? normalizeBrowseFormat(searchParams.get('format'))
    : null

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  if (!open) return null

  const menuLinks = BOTTOM_NAV_LINKS.filter(
    (item) => item.href !== '/tai-khoan' && item.href !== '/tim-kiem'
  )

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
        className={cn('overlay-enter absolute inset-0', overlayMobileMenuBackdrop)}
        onClick={onClose}
      />

      <div
        ref={panelRef}
        className={cn(
          'relative flex min-h-dvh flex-col px-5 pb-8 pt-20 shadow-[inset_1px_0_0_var(--border)]',
          overlayMobileMenuPanel
        )}
      >
        <div
          className="nav-menu-reveal mx-auto mb-6 flex w-full max-w-sm items-center justify-between"
          style={{ animationDelay: '40ms' }}
        >
          <NavBrand compact />
          <div className="flex items-center gap-2">
            <ThemeSwitch />
            <button
              type="button"
              aria-label="Đóng menu"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/[0.04] ring-1 ring-border/50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-foreground/[0.07] hover:ring-accent/25 active:scale-[0.95]"
            >
              <X className="h-5 w-5 text-foreground" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm flex-1 space-y-1">
          {menuLinks.map(({ href, label, icon: Icon, match }, index) => {
            const active = match(pathname)
            return (
              <Link
                key={href}
                href={href}
                style={{ animationDelay: `${80 + index * 55}ms` }}
                className={cn(
                  'nav-menu-reveal flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium transition-colors duration-300',
                  active
                    ? 'bg-accent/12 text-accent ring-1 ring-accent/25'
                    : 'text-foreground hover:bg-foreground/[0.05]'
                )}
                onClick={onClose}
              >
                <Icon className="h-5 w-5" strokeWidth={ICON_STROKE} />
                {label}
              </Link>
            )
          })}
          {FORMAT_NAV_LINKS.map(({ href, label, icon: Icon, format }, index) => {
            const active = activeFormat === format
            return (
              <Link
                key={href}
                href={href}
                style={{ animationDelay: `${80 + (menuLinks.length + index) * 55}ms` }}
                className={cn(
                  'nav-menu-reveal flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium transition-colors duration-300',
                  active
                    ? 'bg-accent/12 text-accent ring-1 ring-accent/25'
                    : 'text-foreground hover:bg-foreground/[0.05]'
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
          className="nav-menu-reveal mx-auto mt-8 w-full max-w-sm space-y-4 border-t border-border/60 pt-6"
          style={{ animationDelay: '420ms' }}
        >
          {isGuest ? (
            <Link
              href="/dang-nhap"
              onClick={onClose}
              className="flex w-full items-center justify-center rounded-2xl bg-btn-primary px-4 py-3.5 text-sm font-medium text-btn-primary-fg transition-all duration-300 hover:bg-btn-primary-hover active:scale-[0.98]"
            >
              Đăng nhập
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                logout()
                onClose()
                router.push('/')
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-medium text-destructive ring-1 ring-destructive/25 transition-all duration-300 hover:bg-destructive/10 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" strokeWidth={ICON_STROKE} />
              Đăng xuất
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function AuthAction() {
  const user = useAuthStore((s) => s.user)

  if (user?.isGuest) {
    return (
      <Link
        href="/dang-nhap"
        className={cn('group hidden shrink-0 gap-1 lg:inline-flex', btnPrimaryPillHeader)}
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
      className="group hidden shrink-0 items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-sm font-medium ring-1 ring-border/45 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.97] lg:inline-flex"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/20">
        <User className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
      </span>
      <span className="max-w-[7rem] truncate">{user?.nickname ?? 'Tài khoản'}</span>
    </Link>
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

  // Reader tự có top bar riêng (ReaderTopBar) — render cả header site nữa là
  // hai thanh chồng lên nhau.
  if (isAuthRoute(pathname) || isReaderRoute(pathname)) return null

  const isReader = isReaderRoute(pathname)
  const isSearchPage = pathname.startsWith('/tim-kiem')
  const immersiveHidden = isReader && scrollHidden && !menuOpen && !searchOpen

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
                <DesktopNavLinks pathname={pathname} />
                <GenreNavDropdown />

                <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <NavSearchDropdown
                    open={searchOpen && !isSearchPage}
                    onOpenChange={setSearchOpen}
                    delegateFocusToPage={isSearchPage}
                    onDelegateFocus={() => setMenuOpen(false)}
                  />

                  <ThemeToggle className="hidden lg:flex" />

                  <NotificationBell />

                  <AuthAction />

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
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false)
          setSearchOpen(false)
        }}
        pathname={pathname}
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

