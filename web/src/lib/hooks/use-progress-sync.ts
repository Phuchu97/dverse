'use client'

import { useCallback, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { appApi } from '@/lib/api/app'
import { postKeepalive } from '@/lib/api/client'
import { READ_THRESHOLD_PERCENT } from '@/lib/progress'
import { saveLocalProgress } from '@/lib/reader'

/**
 * Reader báo vị trí mỗi lần lật trang / cuộn. Gom lại thành 1 request mỗi
 * khoảng này thay vì mỗi sự kiện một request.
 */
const FLUSH_INTERVAL_MS = 9_000

type Payload = {
  seriesId: string
  chapterId: string
  pageNumber: number
  percent: number
}

type Options = {
  seriesId?: string
  seriesSlug?: string
  chapterId: string
  /** chỉ gửi lên server khi đã đăng nhập; guest vẫn lưu localStorage */
  enabled: boolean
  /** chương đã đọc từ phiên trước → không cần invalidate cache lại */
  alreadyRead?: boolean
}

/**
 * Quản lý việc lưu tiến độ đọc: lưu local, gom request, chốt sổ khi rời trang,
 * và làm mới cache khi một chương vừa được đánh dấu đã đọc.
 */
export function useProgressSync({
  seriesId,
  seriesSlug,
  chapterId,
  enabled,
  alreadyRead = false,
}: Options) {
  const queryClient = useQueryClient()
  const pending = useRef<Payload | null>(null)
  const lastSent = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const marked = useRef(alreadyRead)
  // Giữ slug trong ref để invalidateAfterRead không phải nằm trong deps chain
  // (slug tới sau khi metaQuery xong, không nên tạo lại flush/report).
  const slugRef = useRef(seriesSlug)
  useEffect(() => {
    slugRef.current = seriesSlug
  }, [seriesSlug])

  const invalidateAfterRead = useCallback(() => {
    const slug = slugRef.current
    // Card "Tiếp tục đọc" ở trang chủ + tab Đang đọc/Hoàn thành ở thư viện.
    queryClient.invalidateQueries({ queryKey: ['reading'] })
    queryClient.invalidateQueries({ queryKey: ['library'] })
    if (slug) {
      // Khớp chính xác, không dùng prefix ['series'] — trang chủ cũng giữ
      // ['series','home',...] và sẽ bị refetch vô ích.
      queryClient.invalidateQueries({ queryKey: ['series', slug] })
      queryClient.invalidateQueries({ queryKey: ['series-for-chapter', slug] })
    }
  }, [queryClient])

  const flush = useCallback(
    (mode: 'idle' | 'terminal' = 'idle', markRead = false) => {
      if (timer.current) {
        clearTimeout(timer.current)
        timer.current = null
      }
      const payload = pending.current
      pending.current = null
      if (!payload) return

      // IntersectionObserver bắn lại cùng một trang khi cuộn lên/xuống —
      // bỏ qua nếu không có gì thay đổi.
      const key = JSON.stringify(payload)
      if (key === lastSent.current) return
      lastSent.current = key

      if (mode === 'terminal') {
        postKeepalive('/app/reading-progress', payload)
        return
      }
      appApi
        .upsertProgress(payload)
        .then((res) => {
          if (markRead || res?.chapterJustRead) invalidateAfterRead()
        })
        .catch(() => {
          lastSent.current = null // cho phép thử lại lần sau
        })
    },
    [invalidateAfterRead]
  )

  const report = useCallback(
    ({ pageNumber, percent }: { pageNumber?: number; percent: number }) => {
      if (!seriesId) return
      // Guest cũng được lưu local để "Tiếp tục đọc" trên máy đó vẫn đúng.
      saveLocalProgress(seriesId, chapterId, { pageNumber, percent })
      if (!enabled) return

      pending.current = {
        seriesId,
        chapterId,
        pageNumber: pageNumber ?? pending.current?.pageNumber ?? 0,
        percent,
      }

      // Vượt ngưỡng đọc / đọc hết → gửi ngay, không chờ throttle, để dấu
      // "đã đọc" và % không bị trễ.
      const crossing = percent >= READ_THRESHOLD_PERCENT && !marked.current
      if (crossing) marked.current = true
      if (crossing || percent >= 100) {
        flush('idle', crossing)
        return
      }
      // Lần đầu của chương → gửi ngay để "Tiếp tục đọc" trỏ đúng chương.
      if (lastSent.current === null) {
        flush('idle')
        return
      }
      if (!timer.current) {
        timer.current = setTimeout(() => flush('idle'), FLUSH_INTERVAL_MS)
      }
    },
    [chapterId, enabled, flush, seriesId]
  )

  // Đổi chương / rời reader → chốt sổ rồi reset trạng thái của chương.
  useEffect(() => {
    return () => {
      flush('terminal')
      pending.current = null
      lastSent.current = null
      marked.current = false
    }
  }, [chapterId, flush])

  // Ẩn tab (mobile background) / đóng tab / bfcache của Safari.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush('terminal')
    }
    const onPageHide = () => flush('terminal')
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [flush])

  return { report }
}
