'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Moon, Sun } from 'lucide-react'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { prefersReducedMotion } from '@/lib/gsap/presets'
import { cn } from '@/lib/utils'

gsap.registerPlugin(useGSAP)

const THUMB_TRAVEL = 20
const SWITCH_DURATION = 0.46
const SWITCH_EASE = 'power3.inOut'

function applySwitchVisuals(
  thumb: HTMLElement,
  sun: HTMLElement,
  moon: HTMLElement,
  dark: boolean,
  instant: boolean
) {
  const props = {
    duration: instant ? 0 : SWITCH_DURATION,
    ease: SWITCH_EASE,
    overwrite: 'auto' as const,
    force3D: true,
  }

  gsap.to(thumb, { x: dark ? THUMB_TRAVEL : 0, ...props })

  gsap.to(sun, {
    autoAlpha: dark ? 0 : 1,
    scale: dark ? 0.84 : 1,
    rotation: dark ? -40 : 0,
    ...props,
  })

  gsap.to(moon, {
    autoAlpha: dark ? 1 : 0,
    scale: dark ? 1 : 0.84,
    rotation: dark ? 0 : 40,
    ...props,
  })
}

/** Toggle on/off cho menu mobile — animation GSAP. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useHydrated()
  const trackRef = useRef<HTMLButtonElement>(null)
  const thumbRef = useRef<HTMLSpanElement>(null)
  const sunWrapRef = useRef<HTMLSpanElement>(null)
  const moonWrapRef = useRef<HTMLSpanElement>(null)
  const didMount = useRef(false)
  const animatingRef = useRef(false)

  const isDark = resolvedTheme === 'dark'
  const [visualDark, setVisualDark] = useState<boolean | null>(null)
  const displayDark = visualDark ?? isDark

  useEffect(() => {
    if (animatingRef.current) return
    setVisualDark(isDark)
  }, [isDark])

  useGSAP(
    () => {
      const thumb = thumbRef.current
      const sun = sunWrapRef.current
      const moon = moonWrapRef.current
      if (!thumb || !sun || !moon) return

      const instant = !didMount.current || prefersReducedMotion()
      didMount.current = true

      applySwitchVisuals(thumb, sun, moon, displayDark, instant)
    },
    { scope: trackRef, dependencies: [displayDark], revertOnUpdate: false }
  )

  const handleToggle = useCallback(() => {
    const track = trackRef.current
    const nextDark = !displayDark

    animatingRef.current = true
    setVisualDark(nextDark)

    if (track && !prefersReducedMotion()) {
      gsap.fromTo(
        track,
        { scale: 1 },
        {
          scale: 0.94,
          duration: 0.1,
          ease: 'power2.in',
          yoyo: true,
          repeat: 1,
          overwrite: 'auto',
        }
      )
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTheme(nextDark ? 'dark' : 'light')
        window.setTimeout(() => {
          animatingRef.current = false
        }, prefersReducedMotion() ? 0 : SWITCH_DURATION * 1000 + 40)
      })
    })
  }, [setTheme, displayDark])

  if (!mounted) {
    return <span className={cn('h-7 w-12', className)} aria-hidden />
  }

  return (
    <button
      ref={trackRef}
      type="button"
      role="switch"
      aria-checked={displayDark}
      aria-label={displayDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
      title={displayDark ? 'Giao diện sáng' : 'Giao diện tối'}
      onClick={handleToggle}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 ring-1',
        'transition-[background-color,box-shadow] duration-[460ms] ease-[cubic-bezier(0.32,0.72,0,1)]',
        displayDark
          ? 'bg-accent/35 ring-accent/45'
          : 'bg-foreground/[0.08] ring-border/50',
        className
      )}
    >
      <span
        ref={thumbRef}
        aria-hidden
        className="absolute left-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-card shadow-[0_1px_3px_rgba(0,0,0,0.18)] will-change-transform [transform:translateZ(0)]"
      >
        <span
          ref={sunWrapRef}
          className="absolute inset-0 flex items-center justify-center will-change-[transform,opacity]"
          style={{ opacity: displayDark ? 0 : 1 }}
        >
          <Sun className="h-3.5 w-3.5 text-muted" strokeWidth={1.5} />
        </span>
        <span
          ref={moonWrapRef}
          className="absolute inset-0 flex items-center justify-center will-change-[transform,opacity]"
          style={{ opacity: displayDark ? 1 : 0 }}
        >
          <Moon className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
        </span>
      </span>
    </button>
  )
}

/** Bấm một lần chuyển sáng ↔ tối. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useHydrated()

  if (!mounted) {
    return <span className={cn('h-9 w-9', className)} aria-hidden />
  }

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
      title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-border/40 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
        'hover:bg-foreground/[0.05] hover:ring-accent/25 active:scale-[0.95]',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-muted" strokeWidth={1.5} />
      ) : (
        <Moon className="h-4 w-4 text-muted" strokeWidth={1.5} />
      )}
    </button>
  )
}

/** Segmented control cho trang tài khoản — chỉ sáng / tối. */
export function ThemeSegmented() {
  const { theme, setTheme } = useTheme()
  const mounted = useHydrated()

  if (!mounted) return <div className="h-10" aria-hidden />

  const modes = [
    { id: 'light', label: 'Sáng', icon: Sun },
    { id: 'dark', label: 'Tối', icon: Moon },
  ] as const

  return (
    <div className="inline-flex gap-1 rounded-full bg-foreground/[0.04] p-1 ring-1 ring-border/40">
      {modes.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => setTheme(id)}
          aria-pressed={theme === id}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]',
            theme === id
              ? 'bg-card text-foreground shadow-soft ring-1 ring-border/50'
              : 'text-muted hover:text-foreground'
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
          {label}
        </button>
      ))}
    </div>
  )
}
