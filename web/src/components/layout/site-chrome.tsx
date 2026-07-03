'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Home, Library, Search, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

export function SiteHeader() {
  const user = useAuthStore((s) => s.user)
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/images/logo-dverse.jpeg"
            alt="DVERSE"
            width={32}
            height={32}
            className="rounded-md"
          />
          <span className="text-lg font-semibold tracking-tight">DVERSE</span>
        </Link>

        <Link
          href="/tim-kiem"
          className={cn(
            'hidden items-center gap-2 rounded-full border border-border px-4 py-1.5 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground sm:flex',
            pathname.startsWith('/tim-kiem') && 'border-accent/50 text-foreground'
          )}
        >
          <Search className="h-4 w-4" />
          Tìm truyện...
        </Link>

        <div className="flex items-center gap-2">
          {user?.isGuest ? (
            <Link
              href="/dang-nhap"
              className="rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-background transition-colors hover:bg-accent-hover"
            >
              Đăng nhập
            </Link>
          ) : (
            <Link
              href="/tai-khoan"
              className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm transition-colors hover:border-accent/40"
            >
              <User className="h-4 w-4" />
              {user?.nickname ?? 'Tài khoản'}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

export function MobileBottomNav() {
  const pathname = usePathname()
  const isReader = pathname.startsWith('/chuong/')

  if (isReader) return null

  const links = [
    { href: '/', label: 'Trang chủ', icon: Home },
    { href: '/tim-kiem', label: 'Tìm kiếm', icon: Search },
    { href: '/thu-vien', label: 'Thư viện', icon: Library },
    { href: '/tai-khoan', label: 'Tài khoản', icon: User },
  ]

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-background/90 backdrop-blur-md sm:hidden">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1 text-xs transition-colors',
                active ? 'text-accent' : 'text-muted'
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/50 bg-background/50 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent" />
          <span className="text-sm text-muted">Đọc truyện tranh, webtoon & tiểu thuyết</span>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted">
          <Link href="/dieu-khoan" className="hover:text-foreground">
            Điều khoản
          </Link>
          <Link href="/chinh-sach" className="hover:text-foreground">
            Chính sách
          </Link>
          <Link href="/faq" className="hover:text-foreground">
            FAQ
          </Link>
        </div>
      </div>
    </footer>
  )
}
