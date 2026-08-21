'use client'

import { useCallback, useEffect, useState } from 'react'
import type React from 'react'
import { useRouter } from 'next/navigation'

/* ---------- Tiến độ đọc local ---------- */

const PROGRESS_KEY = 'dverse-reading-progress'

export type LocalProgressEntry = {
  chapterId: string
  pageNumber?: number
  percent?: number
}

export function saveLocalProgress(
  seriesId: string,
  chapterId: string,
  update: { pageNumber?: number; percent?: number }
) {
  if (typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    const data: Record<string, LocalProgressEntry> = raw ? JSON.parse(raw) : {}
    const prev = data[seriesId]
    // Merge thay vì thay thế: manga chỉ gửi pageNumber, novel chỉ gửi percent —
    // ghi đè cả entry sẽ xoá mất key kia. Đổi chương thì bỏ vị trí cũ.
    const base: LocalProgressEntry = prev?.chapterId === chapterId ? prev : { chapterId }
    data[seriesId] = {
      ...base,
      chapterId,
      ...(update.pageNumber !== undefined && { pageNumber: update.pageNumber }),
      ...(update.percent !== undefined && { percent: update.percent }),
    }
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data))
  } catch {
    // quota đầy / JSON hỏng — tiến độ local không critical, bỏ qua
  }
}

export function getLocalProgress(seriesId: string): LocalProgressEntry | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Record<string, LocalProgressEntry>
    return data[seriesId] ?? null
  } catch {
    return null
  }
}

/* ---------- Keyboard navigation ---------- */

export function useChapterKeyboardNav(prevId?: string, nextId?: string) {
  const router = useRouter()

  const navigate = useCallback(
    (dir: 'prev' | 'next') => {
      const id = dir === 'prev' ? prevId : nextId
      if (id) router.push(`/chuong/${id}`)
    },
    [prevId, nextId, router]
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === 'ArrowLeft') navigate('prev')
      if (e.key === 'ArrowRight') navigate('next')
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [navigate])
}

/* ---------- Reader preferences (persist localStorage) ---------- */

export type ReaderTheme = 'app' | 'light' | 'dark' | 'sepia'

export type ReaderPrefs = {
  theme: ReaderTheme
  maxWidth: number
  fontSize: number
  lineHeight: number
}

const PREFS_KEY = 'dverse-reader-prefs'

const DEFAULT_PREFS: ReaderPrefs = {
  theme: 'app',
  maxWidth: 800,
  fontSize: 18,
  lineHeight: 1.8,
}

function loadPrefs(): ReaderPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PREFS
  }
}

export function useReaderPrefs() {
  // Lazy init: SSR trả default, client đọc localStorage ngay lần render đầu
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs)

  const update = useCallback((patch: Partial<ReaderPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next))
      } catch {
        // storage đầy/không khả dụng — bỏ qua, prefs vẫn hoạt động trong session
      }
      return next
    })
  }, [])

  return { prefs, update }
}

/** Style bề mặt đọc theo theme reader — token hóa, không hardcode trong component. */
export function readerSurfaceStyle(theme: ReaderTheme): React.CSSProperties | undefined {
  switch (theme) {
    case 'light':
      return { backgroundColor: '#f8fafb', color: '#1a2230' }
    case 'dark':
      return { backgroundColor: '#0c1117', color: '#dfe6ee' }
    case 'sepia':
      return { backgroundColor: '#f3ead9', color: '#43341f' }
    default:
      return undefined
  }
}
