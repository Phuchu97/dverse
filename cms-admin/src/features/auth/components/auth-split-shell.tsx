'use client'

import { Logo } from '@/assets/logo'
import { ThemeSwitch } from '@/components/theme-switch'
import { useTheme } from '@/context/theme-provider'
import { illustrationSrc } from '@/lib/illustrations'
import {
  overlayAuthLightSplit,
  overlayAuthLtr,
  overlayAuthSeam,
  overlayAuthTop,
} from '@/lib/overlays'
import { cn } from '@/lib/utils'

const AUTH_BACKGROUNDS = {
  dark: illustrationSrc('login'),
  light: illustrationSrc('loginLight'),
} as const

type AuthSplitShellProps = {
  children: React.ReactNode
}

export function AuthSplitShell({ children }: AuthSplitShellProps) {
  const { resolvedTheme } = useTheme()
  const isLight = resolvedTheme === 'light'
  const background = isLight ? AUTH_BACKGROUNDS.light : AUTH_BACKGROUNDS.dark

  return (
    <div className='relative min-h-svh bg-background'>
      <nav
        aria-label='Theme'
        className='pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-end px-5 py-4 sm:px-8'
      >
        <div className='pointer-events-auto rounded-full bg-card/85 ring-1 ring-border/50 shadow-sm backdrop-blur-sm dark:bg-background/70'>
          <ThemeSwitch />
        </div>
      </nav>

      {isLight ? (
        <>
          <div
            className='pointer-events-none absolute inset-0 overflow-hidden lg:hidden'
            aria-hidden
          >
            <img
              src={background}
              alt=''
              className='h-full w-full object-cover object-[72%_center] saturate-[0.92]'
            />
            <div className={cn('absolute inset-0', overlayAuthLtr)} />
          </div>

          <div
            className='pointer-events-none absolute inset-0 hidden overflow-hidden lg:block'
            aria-hidden
          >
            <img
              src={background}
              alt=''
              className='h-full w-full object-cover object-[72%_center] saturate-[1.04] contrast-[1.03]'
            />
            <div className={cn('absolute inset-0', overlayAuthLightSplit)} />
            <div className={cn('absolute inset-0', overlayAuthSeam)} />
          </div>
        </>
      ) : (
        <div className='pointer-events-none absolute inset-0 overflow-hidden' aria-hidden>
          <img
            src={background}
            alt=''
            className='h-full w-full object-cover object-[72%_center] saturate-[0.96] contrast-[1.02]'
          />
          <div className={cn('absolute inset-0', overlayAuthLtr)} />
          <div className={cn('absolute inset-0', overlayAuthTop)} />
        </div>
      )}

      <div className='relative z-10 grid min-h-svh lg:grid-cols-2'>
        <div className='flex flex-col justify-center px-6 py-10 lg:px-12 xl:px-16'>
          <div className='mx-auto flex w-full max-w-sm flex-col gap-6'>
            <div className='mb-2'>
              <Logo className='h-14 w-14' />
              <p className='mt-2 text-xs text-muted-foreground'>
                Content Management System
              </p>
            </div>

            <div
              className={cn(
                'rounded-2xl p-1 ring-1 shadow-sm',
                isLight
                  ? 'bg-card/96 ring-border/50'
                  : 'bg-background/78 ring-border/40 backdrop-blur-md lg:bg-transparent lg:p-0 lg:ring-0 lg:shadow-none lg:backdrop-blur-none'
              )}
            >
              <div
                className={cn(
                  'rounded-[calc(var(--radius-2xl)-0.375rem)] px-4 py-5 sm:px-5',
                  !isLight && 'lg:p-0'
                )}
              >
                {children}
              </div>
            </div>
          </div>
        </div>

        <div className='hidden lg:block' aria-hidden />
      </div>
    </div>
  )
}
