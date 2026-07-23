'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { cn } from '@/lib/utils'

const ICON_STROKE = 1.5

const FORMATS = [
  {
    id: 'manga',
    href: '/tim-kiem?format=manga',
    label: 'Manga / Truyện tranh',
    desc: 'Đọc truyện tranh theo từng chương với hình ảnh sống động.',
    image: '/formats/manga-book.png',
    imageAlt: 'Cuốn sách manga mở trang',
    ring: 'ring-accent-bright/45 group-hover:ring-accent-bright/70',
    glow: 'shadow-[0_0_40px_-12px_color-mix(in_srgb,var(--dverse-accent-bright)_55%,transparent)]',
    wash: 'bg-[radial-gradient(ellipse_at_100%_50%,color-mix(in_srgb,var(--dverse-accent-bright)_22%,transparent),transparent_58%)]',
    iconBox:
      'bg-[#0a1214] ring-accent-bright/50 shadow-[inset_0_0_24px_-4px_color-mix(in_srgb,var(--dverse-accent-bright)_35%,transparent),0_0_28px_-8px_color-mix(in_srgb,var(--dverse-accent-bright)_50%,transparent)]',
    arrow:
      'text-accent-bright ring-accent-bright/55 group-hover:bg-accent-bright group-hover:text-on-accent group-hover:ring-accent-bright',
  },
  {
    id: 'light_novel',
    href: '/tim-kiem?format=light_novel',
    label: 'Light novel / Tiểu thuyết',
    desc: 'Đắm chìm trong thế giới chữ nghĩa với nội dung sâu sắc.',
    image: '/formats/novel-scroll.png',
    imageAlt: 'Cuộn giấy tiểu thuyết',
    ring: 'ring-[#c9a227]/45 group-hover:ring-[#c9a227]/70',
    glow: 'shadow-[0_0_40px_-12px_color-mix(in_srgb,#c9a227_50%,transparent)]',
    wash: 'bg-[radial-gradient(ellipse_at_100%_50%,color-mix(in_srgb,#c9a227_18%,transparent),transparent_58%)]',
    iconBox:
      'bg-[#12100a] ring-[#c9a227]/50 shadow-[inset_0_0_24px_-4px_color-mix(in_srgb,#c9a227_30%,transparent),0_0_28px_-8px_color-mix(in_srgb,#c9a227_45%,transparent)]',
    arrow:
      'text-[#c9a227] ring-[#c9a227]/55 group-hover:bg-[#c9a227] group-hover:text-[#1c1b19] group-hover:ring-[#c9a227]',
  },
] as const

export function FormatGateway({ className }: { className?: string }) {
  return (
    <RevealSection className={cn('space-y-5', className)}>
      <div className="max-w-xl">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-accent-bright">
          Định dạng
        </p>
       
        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted">
          Mỗi định dạng mang đến trải nghiệm riêng, chọn loại phù hợp với bạn.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {FORMATS.map((fmt) => (
          <Link
            key={fmt.id}
            href={fmt.href}
            className={cn(
              'group relative flex items-center gap-3.5 overflow-hidden rounded-2xl bg-card px-4 py-3.5 ring-1 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.995] sm:gap-4 sm:px-5 sm:py-4',
              fmt.ring,
              fmt.glow
            )}
          >
            <div className={cn('pointer-events-none absolute inset-0', fmt.wash)} />

            <span
              className={cn(
                'relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 transition-transform duration-500 group-hover:scale-[1.03] sm:h-16 sm:w-16 sm:rounded-[0.9rem]',
                fmt.iconBox
              )}
            >
              <Image
                src={fmt.image}
                alt={fmt.imageAlt}
                width={128}
                height={128}
                className="h-[118%] w-[118%] object-cover object-center"
                priority={fmt.id === 'manga'}
              />
            </span>

            <div className="relative min-w-0 flex-1">
              <h3 className="text-[15px] font-semibold tracking-tight sm:text-base">{fmt.label}</h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-[13px]">
                {fmt.desc}
              </p>
            </div>

            <span
              className={cn(
                'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                fmt.arrow
              )}
            >
              <ArrowUpRight className="h-4 w-4" strokeWidth={ICON_STROKE} />
            </span>
          </Link>
        ))}
      </div>
    </RevealSection>
  )
}
