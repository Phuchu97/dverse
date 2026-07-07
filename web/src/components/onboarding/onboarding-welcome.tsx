'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BookOpen, Compass, Heart, Sparkles } from 'lucide-react'
import { DverseLogo } from '@/components/brand/dverse-logo'
import { BlurText } from '@/components/react-bits'
import { overlayModalStrong } from '@/lib/overlays'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { btnPrimaryFull, btnPrimaryPill, btnTabActive } from '@/lib/button-styles'
import { cn } from '@/lib/utils'

const ONBOARDING_SLIDES = [
  {
    id: 'welcome',
    eyebrow: 'Chào mừng',
    title: 'Chào mừng đến DVERSE',
    desc: 'Đọc truyện tranh, webtoon và tiểu thuyết — nội dung được cập nhật và duyệt xuất bản mỗi ngày.',
    image: '/onboarding/onboarding-01-welcome.png',
    icon: Sparkles,
  },
  {
    id: 'discover',
    eyebrow: 'Khám phá',
    title: 'Tìm truyện phù hợp',
    desc: 'Tìm kiếm theo tên, xem bảng xếp hạng hot và truyện mới cập nhật trên trang chủ.',
    image: '/onboarding/onboarding-02-discover.png',
    icon: Compass,
  },
  {
    id: 'read',
    eyebrow: 'Đọc truyện',
    title: 'Reader mượt, nhớ tiến độ',
    desc: 'Trải nghiệm đọc tối ưu cho manga và webtoon. Đăng nhập để lưu chương đang đọc trên mọi thiết bị.',
    image: '/onboarding/onboarding-03-read.png',
    icon: BookOpen,
  },
  {
    id: 'library',
    eyebrow: 'Thư viện',
    title: 'Theo dõi & yêu thích',
    desc: 'Lưu truyện yêu thích, theo dõi series và quản lý danh sách đọc trong thư viện cá nhân.',
    image: '/onboarding/onboarding-04-library.png',
    icon: Heart,
  },
] as const

const GENRE_OPTIONS = [
  'Hành động',
  'Lãng mạn',
  'Hài hước',
  'Kinh dị',
  'Fantasy',
  'Slice of life',
  'Isekai',
  'Drama',
]

function shouldShowOnboarding(): boolean {
  const seen = localStorage.getItem('dverse-onboarding-seen')
  const justLoggedIn = sessionStorage.getItem('dverse-just-logged-in')
  return !seen || justLoggedIn === '1'
}

export function OnboardingWelcome() {
  const hydrated = useHydrated()
  const [dismissed, setDismissed] = useState(false)
  const [step, setStep] = useState(0)
  const [genres, setGenres] = useState<string[]>([])

  const visible = hydrated && !dismissed && shouldShowOnboarding()
  const totalSteps = ONBOARDING_SLIDES.length + 1
  const isGenreStep = step === ONBOARDING_SLIDES.length
  const slide = ONBOARDING_SLIDES[step]
  const progress = ((step + 1) / totalSteps) * 100

  const dismiss = () => {
    localStorage.setItem('dverse-onboarding-seen', '1')
    sessionStorage.removeItem('dverse-just-logged-in')
    if (genres.length >= 3) {
      localStorage.setItem('dverse-favorite-genres', JSON.stringify(genres))
    }
    setDismissed(true)
  }

  const toggleGenre = (g: string) => {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : prev.length < 5 ? [...prev, g] : prev
    )
  }

  const goNext = () => {
    if (!isGenreStep) setStep((s) => s + 1)
    else dismiss()
  }

  if (!visible) return null

  return (
    <div
      className={cn(
        'overlay-enter fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center sm:p-6',
        overlayModalStrong
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="panel-enter w-full max-w-md rounded-[1.75rem] bg-foreground/[0.03] p-1.5 ring-1 ring-border/45 shadow-lift sm:max-w-[420px]">
        <div className="overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          {!isGenreStep ? (
            <div className="relative aspect-[4/3] w-full overflow-hidden dark:bg-background/40">
              <Image
                key={slide.id}
                src={slide.image}
                alt=""
                fill
                priority={step === 0}
                sizes="(max-width: 420px) 100vw, 420px"
                className="object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card via-card/20 to-transparent" />
              {step === 0 && (
                <div className="absolute left-4 top-4">
                  <DverseLogo size={44} priority />
                </div>
              )}
            </div>
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-accent/10 via-background to-background px-6">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 ring-1 ring-accent/25">
                <Heart className="h-7 w-7 text-accent" strokeWidth={1.5} aria-hidden />
              </span>
              <p className="text-center text-sm text-muted">Giúp DVERSE gợi ý truyện phù hợp hơn</p>
            </div>
          )}

          <div className="px-6 pb-6 pt-5">
            <div className="mb-5">
              <div className="mb-3 h-1 overflow-hidden rounded-full bg-foreground/[0.06]">
                <div
                  className="h-full rounded-full bg-btn-primary transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                  {isGenreStep ? 'Cá nhân hóa' : slide.eyebrow}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-muted">
                  {step + 1}/{totalSteps}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-left">
              {!isGenreStep && slide.icon && (
                <slide.icon className="mb-1 h-4 w-4 text-accent" strokeWidth={1.5} aria-hidden />
              )}
              <BlurText
                key={isGenreStep ? 'genres' : slide.id}
                as="h2"
                id="onboarding-title"
                text={isGenreStep ? 'Chọn thể loại yêu thích' : slide.title}
                className="text-balance text-xl font-semibold tracking-tight"
                delay={45}
                animationFrom={{ filter: 'blur(8px)', opacity: 0, y: -12 }}
                animationTo={[
                  { filter: 'blur(3px)', opacity: 0.7, y: 2 },
                  { filter: 'blur(0px)', opacity: 1, y: 0 },
                ]}
                stepDuration={0.26}
              />
              <p className="text-sm leading-relaxed text-muted">
                {isGenreStep
                  ? 'Chọn ít nhất 3 thể loại (tối đa 5). Bạn có thể bỏ qua bước này.'
                  : slide.desc}
              </p>
            </div>

            {isGenreStep && (
              <div className="mt-4 flex flex-wrap gap-2">
                {GENRE_OPTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenre(g)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 active:scale-[0.98]',
                      genres.includes(g)
                        ? btnTabActive
                        : 'bg-foreground/[0.04] text-muted ring-1 ring-border/50 hover:ring-accent/30'
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            {!isGenreStep && step === 2 && (
              <p className="mt-3 text-xs text-muted">
                Chưa có tài kản?{' '}
                <Link href="/dang-ky" className="text-accent hover:underline">
                  Đăng ký miễn phí
                </Link>{' '}
                hoặc{' '}
                <Link href="/dang-nhap" className="text-accent hover:underline">
                  đăng nhập
                </Link>
                .
              </p>
            )}

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={goNext}
                disabled={isGenreStep && genres.length < 3}
                className={cn('group w-full gap-2', btnPrimaryFull, btnPrimaryPill)}
              >
                {!isGenreStep
                  ? step < ONBOARDING_SLIDES.length - 1
                    ? 'Tiếp tục'
                    : 'Tiếp theo'
                  : 'Bắt đầu khám phá'}
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-background/15 transition-transform duration-300 group-hover:translate-x-0.5">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </span>
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="py-1.5 text-xs text-muted transition-colors hover:text-foreground"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
