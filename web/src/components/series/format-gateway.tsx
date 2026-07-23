'use client'

import Link from 'next/link'
import { ArrowUpRight, BookOpen, ScrollText } from 'lucide-react'
import { RevealSection } from '@/components/react-bits'
import { cn } from '@/lib/utils'

const ICON_STROKE = 1.5

const FORMATS = [
  {
    id: 'manga',
    href: '/tim-kiem?format=manga',
    label: 'Manga / Truyện tranh',
    desc: 'Ảnh trang — đọc dọc hoặc ngang',
    icon: BookOpen,
    wash: 'bg-[radial-gradient(ellipse_at_88%_50%,color-mix(in_srgb,var(--dverse-accent)_16%,transparent),transparent_58%)]',
    iconClass: 'text-accent',
  },
  {
    id: 'light_novel',
    href: '/tim-kiem?format=light_novel',
    label: 'Light novel / Tiểu thuyết',
    desc: 'Nội dung text cho mỗi chapter',
    icon: ScrollText,
    wash: 'bg-[radial-gradient(ellipse_at_88%_50%,color-mix(in_srgb,var(--dverse-warm)_14%,transparent),transparent_58%)]',
    iconClass: 'text-warm',
  },
] as const

export function FormatGateway({ className }: { className?: string }) {
  return (
    <RevealSection className={cn('space-y-5', className)}>
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">
          Format gateway
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Chọn định dạng bạn yêu thích để bắt đầu hành trình.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {FORMATS.map(({ id, href, label, desc, icon: Icon, wash, iconClass }) => (
          <Link
            key={id}
            href={href}
            className="group relative overflow-hidden rounded-2xl bg-card/70 p-5 ring-1 ring-border/45 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:ring-accent/30 active:scale-[0.99] sm:min-h-[9.5rem] sm:p-6"
          >
            <div className={cn('pointer-events-none absolute inset-0', wash)} />
            {/* Decorative panel — depth like cover collage zone in ref */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-6 -top-6 h-36 w-28 rotate-6 rounded-2xl bg-foreground/[0.04] ring-1 ring-border/30 transition-transform duration-500 group-hover:rotate-3 group-hover:scale-105 sm:h-44 sm:w-32"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-8 right-8 h-28 w-20 -rotate-3 rounded-xl bg-foreground/[0.035] ring-1 ring-border/25 transition-transform duration-500 group-hover:-rotate-1 sm:h-32 sm:w-24"
            />

            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl bg-background/70 ring-1 ring-border/45',
                    iconClass
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={ICON_STROKE} />
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.04] ring-1 ring-border/40 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-4 w-4 text-muted" strokeWidth={ICON_STROKE} />
                </span>
              </div>

              <div className="mt-5 max-w-[70%]">
                <h3 className="text-lg font-semibold tracking-tight sm:text-xl">
                  <span className="bg-gradient-to-r from-accent to-accent bg-[length:100%_1.5px] bg-left-bottom bg-no-repeat pb-0.5">
                    {label}
                  </span>
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </RevealSection>
  )
}
