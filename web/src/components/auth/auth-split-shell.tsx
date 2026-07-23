'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { ArrowLeft } from 'lucide-react'
import { BlurText } from '@/components/react-bits'
import { overlayAuthLtr, overlayAuthSeam, overlayAuthTop } from '@/lib/overlays'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { cn } from '@/lib/utils'

const AUTH_BACKGROUNDS = {
  dark: '/backgrounds/dverse-bg-auth-ticket-booth.png',
  light: '/backgrounds/dverse-bg-auth-ticket-booth-light.png',
} as const

type AuthSplitShellProps = {
  children: React.ReactNode
  title?: string
  subtitle?: string
}

export function AuthSplitShell({ children, title, subtitle }: AuthSplitShellProps) {
  const { resolvedTheme } = useTheme()
  const mounted = useHydrated()
  const isLight = mounted && resolvedTheme === 'light'
  const background = isLight ? AUTH_BACKGROUNDS.light : AUTH_BACKGROUNDS.dark

  return (
    <PageTransition className="relative min-h-[100dvh] bg-background">
      <nav
        aria-label="Giao diện"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-end px-5 py-4 sm:px-8"
      >
        <ThemeToggle className="pointer-events-auto bg-card/80 backdrop-blur-sm dark:bg-background/70" />
      </nav>

      {isLight ? (
        <>
          {/* Mobile: ảnh mờ + gradient trái */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden lg:hidden" aria-hidden>
            <Image
              src={background}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[72%_center] saturate-[0.92]"
            />
            <div className={cn('absolute inset-0', overlayAuthLtr)} />
          </div>

          {/* Desktop: ảnh full + gradient 50/50 + feather giao thoa */}
          <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block" aria-hidden>
            <Image
              src={background}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[72%_center] saturate-[1.04] contrast-[1.03]"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_srgb,var(--background)_96%,transparent)_36%,color-mix(in_srgb,var(--background)_52%,transparent)_48%,transparent_58%)]" />
            <div className={cn('absolute inset-0', overlayAuthSeam)} />
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <Image
            src={background}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[72%_center] saturate-[0.95]"
          />
          <div className={cn('absolute inset-0', overlayAuthLtr)} />
          <div className={cn('absolute inset-0', overlayAuthTop)} />
        </div>
      )}

      <div className="relative z-10 grid min-h-[100dvh] lg:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-sm space-y-6">
            <Link href="/" className="flex items-center gap-2.5">
              <Image
                src="/images/logo-dverse.jpeg"
                alt="DVERSE"
                width={40}
                height={40}
                className="rounded-lg ring-1 ring-border/40"
              />
              <span className="text-xl font-semibold tracking-tight text-foreground">DVERSE</span>
            </Link>

            {(title || subtitle) && (
              <div>
                {title && (
                  <BlurText
                    as="h1"
                    text={title}
                    className="text-2xl font-bold tracking-tight text-foreground"
                    delay={55}
                    animationFrom={{ filter: 'blur(8px)', opacity: 0, y: -14 }}
                    animationTo={[
                      { filter: 'blur(3px)', opacity: 0.65, y: 3 },
                      { filter: 'blur(0px)', opacity: 1, y: 0 },
                    ]}
                    stepDuration={0.28}
                  />
                )}
                {subtitle && (
                  <BlurText
                    as="p"
                    text={subtitle}
                    className="mt-1 text-sm text-muted"
                    delay={40}
                    direction="bottom"
                    animationFrom={{ filter: 'blur(6px)', opacity: 0, y: 12 }}
                    animationTo={[
                      { filter: 'blur(2px)', opacity: 0.7, y: 2 },
                      { filter: 'blur(0px)', opacity: 1, y: 0 },
                    ]}
                    stepDuration={0.26}
                  />
                )}
              </div>
            )}

            <div
              className={cn(
                'rounded-2xl p-1 ring-1 shadow-soft',
                isLight
                  ? 'bg-card/96 ring-border/50'
                  : 'bg-background/78 ring-border/40 backdrop-blur-md dark:bg-transparent dark:p-0 dark:ring-0 dark:shadow-none dark:backdrop-blur-none'
              )}
            >
              <div
                className={cn(
                  'rounded-[calc(var(--radius-2xl)-0.375rem)] px-4 py-5 sm:px-5',
                  !isLight && 'dark:p-0'
                )}
              >
                {children}
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              Quay lại trang chủ
            </Link>
          </div>
        </div>

        <div className="hidden lg:block" aria-hidden />
      </div>
    </PageTransition>
  )
}

export function AuthDivider() {
  return (
    <div className="relative my-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border/50" />
      </div>
      <div className="relative flex justify-center text-xs">
        <span className="bg-card px-3 text-muted dark:bg-background/80">hoặc</span>
      </div>
    </div>
  )
}

export function SocialLoginButtons({
  onGoogle,
  onFacebook,
  disabled,
}: {
  onGoogle?: () => void
  onFacebook?: () => void
  disabled?: boolean
}) {
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={disabled || !onGoogle}
        onClick={onGoogle}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-2.5 text-sm font-medium transition-colors hover:border-accent/35 hover:bg-background/80 disabled:opacity-50 dark:border-border/60 dark:bg-background/35 dark:hover:bg-background/45"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Tiếp tục với Google
      </button>
      <button
        type="button"
        disabled={disabled || !onFacebook}
        onClick={onFacebook}
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-border/60 bg-background/60 px-4 py-2.5 text-sm font-medium transition-colors hover:border-accent/35 hover:bg-background/80 disabled:opacity-50 dark:border-border/60 dark:bg-background/35 dark:hover:bg-background/45"
      >
        <svg className="h-5 w-5" fill="#1877F2" viewBox="0 0 24 24" aria-hidden>
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
        Tiếp tục với Facebook
      </button>
    </div>
  )
}
