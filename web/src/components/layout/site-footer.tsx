'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, ChevronUp } from 'lucide-react'
import { ServiceLinksRow } from '@/components/layout/service-links-row'
import { NAV_SHELL, SITE_FOOTER_ID } from '@/lib/layout'
import { cn } from '@/lib/utils'

const ICON_STROKE = 1.5

const EXPLORE_LINKS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/thu-vien', label: 'Thư viện' },
  { href: '/bang-xep-hang', label: 'Bảng xếp hạng' },
  { href: '/tim-kiem', label: 'Tìm kiếm' },
] as const

const FORMAT_LINKS = [
  { href: '/tim-kiem?format=manga', label: 'Manga / Truyện tranh' },
  { href: '/tim-kiem?format=light_novel', label: 'Light novel / Tiểu thuyết' },
  { href: '/tim-kiem?status=upcoming', label: 'Sắp ra mắt' },
] as const

const SUPPORT_LINKS = [
  { href: '/faq', label: 'Câu hỏi thường gặp' },
  { href: '/lien-he', label: 'Liên hệ' },
  { href: '/dieu-khoan', label: 'Điều khoản sử dụng' },
  { href: '/chinh-sach', label: 'Chính sách bảo mật' },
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

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group/link inline-flex items-center gap-1 text-sm text-muted transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-foreground"
    >
      <span className="border-b border-transparent transition-[border-color] duration-300 group-hover/link:border-foreground/25">
        {label}
      </span>
    </Link>
  )
}

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: readonly { href: string; label: string }[]
}) {
  return (
    <div className="min-w-0">
      <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {title}
      </p>
      <ul className="flex flex-col gap-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <FooterLink href={link.href} label={link.label} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SiteFooter() {
  const pathname = usePathname()

  // Reader + auth: footer ẩn để tập trung nội dung
  if (isReaderRoute(pathname) || isAuthRoute(pathname)) return null

  const year = new Date().getFullYear()

  return (
    <footer
      id={SITE_FOOTER_ID}
      className="relative mt-auto overflow-hidden border-t border-border/50 bg-card/40"
    >
      {/* Ambient lagoon wash — ink & paper, not flat */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,color-mix(in_srgb,var(--dverse-accent)_9%,transparent),transparent_52%),radial-gradient(ellipse_at_88%_100%,color-mix(in_srgb,var(--dverse-warm)_6%,transparent),transparent_48%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent"
      />

      <div className={cn(NAV_SHELL, 'relative py-14 sm:py-16')}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] lg:gap-16">
          {/* Brand — hero signal in footer */}
          <div className="flex max-w-sm flex-col gap-5">
            <Link
              href="/"
              className="group inline-flex w-fit items-center gap-3 transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:opacity-90 active:scale-[0.98]"
            >
              <span className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-foreground/[0.04] ring-1 ring-border/40 transition-[box-shadow] duration-300 group-hover:ring-accent/25">
                <Image
                  src="/images/logo-dverse.jpeg"
                  alt=""
                  width={48}
                  height={48}
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-xl font-semibold tracking-[-0.03em] text-foreground">
                  DVERSE
                </span>
                <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Đọc truyện
                </span>
              </span>
            </Link>

            <p className="text-sm leading-relaxed text-muted text-pretty">
              Nền tảng đọc manga, webtoon và light novel — theo dõi thư viện, xếp
              hạng và chương mới trong một nơi.
            </p>
          </div>

          {/* Link columns — focused paths, not a link farm */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 sm:gap-x-10">
            <FooterColumn title="Khám phá" links={EXPLORE_LINKS} />
            <FooterColumn title="Đọc theo" links={FORMAT_LINKS} />
            <FooterColumn title="Hỗ trợ" links={SUPPORT_LINKS} />
          </div>
        </div>

        {/* Meta bar */}
        <div className="mt-12 flex flex-col gap-5 border-t border-border/40 pt-6 sm:mt-14 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            © {year} DVERSE. Mọi quyền được bảo lưu.
          </p>

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <ServiceLinksRow />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:text-foreground"
            >
              Lên đầu trang
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
