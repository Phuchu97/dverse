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
    <RevealSection className={cn('space-y-7', className)}>
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.26em] text-accent-bright">
          Định dạng
        </p>
        <h2 className="mt-2.5 text-balance text-[1.75rem] font-bold leading-[1.15] tracking-[-0.03em] sm:text-[2rem]">
          Chọn cách bạn muốn đọc
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
          Mỗi định dạng mang đến trải nghiệm riêng, chọn loại phù hợp với bạn.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {FORMATS.map((fmt) => (
          <Link
            key={fmt.id}
            href={fmt.href}
            className={cn(
              'group relative flex min-h-[10rem] flex-col gap-5 overflow-hidden rounded-[1.5rem] bg-card p-5 ring-1 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.995] sm:min-h-[11.5rem] sm:p-6',
              fmt.ring,
              fmt.glow
            )}
          >
            <div className={cn('pointer-events-none absolute inset-0', fmt.wash)} />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(ellipse_at_100%_50%,color-mix(in_srgb,var(--foreground)_4%,transparent),transparent_70%)]"
            />

            <div className="relative flex items-start justify-between gap-3">
              <span
                className={cn(
                  'relative flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-[1.15rem] ring-1 transition-transform duration-500 group-hover:scale-[1.03] sm:h-[5.25rem] sm:w-[5.25rem] sm:rounded-[1.25rem]',
                  fmt.iconBox
                )}
              >
                <Image
                  src={fmt.image}
                  alt={fmt.imageAlt}
                  width={168}
                  height={168}
                  className="h-[118%] w-[118%] object-cover object-center"
                  priority={fmt.id === 'manga'}
                />
              </span>
              <span
                className={cn(
                  'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-11 sm:w-11',
                  fmt.arrow
                )}
              >
                <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={ICON_STROKE} />
              </span>
            </div>

            <div className="relative mt-auto min-w-0">
              <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{fmt.label}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{fmt.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </RevealSection>
  )
}
