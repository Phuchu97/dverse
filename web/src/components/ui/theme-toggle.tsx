'use client'

import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { cn } from '@/lib/utils'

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
