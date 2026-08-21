import type { SeriesProgressSummary } from '@/lib/api/types'

/** Ngưỡng backend đánh dấu chương "đã đọc" — giữ đồng bộ với service/reading_service.go */
export const READ_THRESHOLD_PERCENT = 50

export function clampPercent(value: number | null | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

/**
 * % vị trí trong chương manga theo số trang.
 * Sàn 1 (trang 1 không phải 0%), trần 100 (trang cuối luôn 100%)
 * → truyện 2 trang: 50, 100 · truyện 10 trang: vượt ngưỡng ở trang 5.
 */
export function pagePercent(pageNumber: number, totalPages: number): number {
  if (totalPages <= 0 || pageNumber <= 0) return 0
  if (pageNumber >= totalPages) return 100
  return Math.min(99, Math.max(1, Math.round((pageNumber / totalPages) * 100)))
}

export type SeriesProgressView = {
  /** % HOÀN THÀNH BỘ TRUYỆN — không phải vị trí trong chương */
  percent: number
  read: number
  total: number
  isCaughtUp: boolean
  /** true khi có số liệu thật từ server (đã đăng nhập) */
  hasData: boolean
}

/**
 * Đọc số liệu hoàn thành bộ truyện từ payload server.
 * fallbackChapterPercent chỉ dùng khi server chưa trả seriesProgress
 * (bundle cũ / chưa đăng nhập) — giữ hành vi cũ thay vì tụt về 0%.
 */
export function seriesProgress(
  summary?: SeriesProgressSummary | null,
  fallbackChapterPercent?: number
): SeriesProgressView {
  if (!summary) {
    return {
      percent: clampPercent(fallbackChapterPercent),
      read: 0,
      total: 0,
      isCaughtUp: false,
      hasData: false,
    }
  }
  return {
    percent: clampPercent(summary.percent),
    read: Math.max(0, summary.readChapters ?? 0),
    total: Math.max(0, summary.totalChapters ?? 0),
    isCaughtUp: Boolean(summary.isCaughtUp),
    hasData: true,
  }
}

/**
 * Nhãn tiến độ — LUÔN dẫn bằng số chương, vì số chương chỉ tăng còn % có thể
 * tụt khi truyện ra chương mới (3/10 = 30% → 3/11 = 27%).
 */
export function seriesProgressLabel(v: SeriesProgressView): string {
  if (!v.hasData || v.total <= 0) return `${v.percent}%`
  return `${v.read}/${v.total} chương · ${v.percent}%`
}
