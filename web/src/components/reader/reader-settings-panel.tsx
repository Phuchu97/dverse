'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ReaderPrefs, ReaderTheme } from '@/lib/reader'

const THEMES: { id: ReaderTheme; label: string; swatch: string }[] = [
  { id: 'app', label: 'Theo app', swatch: 'bg-gradient-to-br from-background to-card ring-border' },
  { id: 'light', label: 'Sáng', swatch: 'bg-[#f8fafb] ring-black/10' },
  { id: 'dark', label: 'Tối', swatch: 'bg-[#0c1117] ring-white/20' },
  { id: 'sepia', label: 'Sepia', swatch: 'bg-[#f3ead9] ring-[#a08b62]/40' },
]

type ReaderSettingsPanelProps = {
  open: boolean
  onClose: () => void
  prefs: ReaderPrefs
  onChange: (patch: Partial<ReaderPrefs>) => void
  /** comic: hiện width; novel: hiện font size + line height */
  mode: 'comic' | 'novel'
}

export function ReaderSettingsPanel({
  open,
  onClose,
  prefs,
  onChange,
  mode,
}: ReaderSettingsPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Cài đặt đọc"
      className="panel-enter fixed inset-x-3 bottom-24 z-50 mx-auto max-w-md sm:inset-x-auto sm:right-6"
    >
      <div className="rounded-2xl bg-foreground/[0.04] p-1.5 ring-1 ring-border/50 shadow-lift backdrop-blur-sm">
        <div className="rounded-[calc(var(--radius-2xl)-0.375rem)] bg-card/95 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-tight">Cài đặt đọc</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cài đặt"
              className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-4 space-y-5">
            <div>
              <p className="text-xs font-medium text-muted">Nền đọc</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChange({ theme: t.id })}
                    aria-pressed={prefs.theme === t.id}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg p-2 text-[11px] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.96]',
                      prefs.theme === t.id
                        ? 'bg-accent/10 text-accent ring-1 ring-accent/30'
                        : 'text-muted hover:bg-foreground/[0.04]'
                    )}
                  >
                    <span className={cn('h-6 w-6 rounded-full ring-1', t.swatch)} aria-hidden />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'comic' && (
              <label className="block">
                <span className="flex items-center justify-between text-xs font-medium text-muted">
                  Chiều rộng ảnh
                  <span className="font-mono tabular-nums text-foreground/70">{prefs.maxWidth}px</span>
                </span>
                <input
                  type="range"
                  min={400}
                  max={1200}
                  step={40}
                  value={prefs.maxWidth}
                  onChange={(e) => onChange({ maxWidth: Number(e.target.value) })}
                  className="mt-2 w-full accent-accent"
                />
              </label>
            )}

            {mode === 'novel' && (
              <>
                <label className="block">
                  <span className="flex items-center justify-between text-xs font-medium text-muted">
                    Cỡ chữ
                    <span className="font-mono tabular-nums text-foreground/70">{prefs.fontSize}px</span>
                  </span>
                  <input
                    type="range"
                    min={14}
                    max={28}
                    step={1}
                    value={prefs.fontSize}
                    onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
                    className="mt-2 w-full accent-accent"
                  />
                </label>
                <label className="block">
                  <span className="flex items-center justify-between text-xs font-medium text-muted">
                    Giãn dòng
                    <span className="font-mono tabular-nums text-foreground/70">
                      {prefs.lineHeight.toFixed(1)}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={1.4}
                    max={2.4}
                    step={0.1}
                    value={prefs.lineHeight}
                    onChange={(e) => onChange({ lineHeight: Number(e.target.value) })}
                    className="mt-2 w-full accent-accent"
                  />
                </label>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
