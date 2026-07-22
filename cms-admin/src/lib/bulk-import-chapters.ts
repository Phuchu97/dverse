import { chaptersApi } from '@/lib/api/chapters'
import type { ParsedChapterDraft } from '@/lib/parse-document-chapters'
import type { UnlockDraft } from '@/features/chapters/components/chapter-unlock-form'

export type BulkImportConfig = UnlockDraft

export type BulkImportProgress = {
  phase: 'creating' | 'uploading_text' | 'submitting'
  current: number
  total: number
  chapterTitle?: string
}

const STEPS_PER_CHAPTER = 3

/** Một thanh tiến độ tuyến tính — tránh nhảy % khi chuyển phase/chapter. */
export function bulkImportProgressPercent(
  progress: BulkImportProgress
): number {
  if (progress.total <= 0) return 0

  const phaseOffset =
    progress.phase === 'creating'
      ? 0
      : progress.phase === 'uploading_text'
        ? 1
        : 2

  const completedUnits =
    (progress.current - 1) * STEPS_PER_CHAPTER + phaseOffset
  const totalUnits = progress.total * STEPS_PER_CHAPTER

  return Math.min(100, (completedUnits / totalUnits) * 100)
}

function unlockPayload(config: BulkImportConfig) {
  return {
    unlockType: config.unlockType,
    coinPrice:
      config.unlockType === 'coin' && config.coinPrice
        ? Number(config.coinPrice)
        : undefined,
    wffDays:
      config.unlockType === 'wff' && config.wffDays
        ? Number(config.wffDays)
        : undefined,
    previewPagesCount: undefined,
    previewPercent:
      config.unlockType !== 'free' && config.previewPercent
        ? Number(config.previewPercent)
        : undefined,
    specialTag: config.specialTag || undefined,
  }
}

export async function bulkImportChapters(
  seriesId: string,
  chapters: ParsedChapterDraft[],
  config: BulkImportConfig,
  onProgress?: (progress: BulkImportProgress) => void
): Promise<{ created: number; failed: number }> {
  const selected = chapters.filter((ch) => ch.selected)
  let created = 0
  let failed = 0

  for (let i = 0; i < selected.length; i++) {
    const draft = selected[i]
    const chapterNumber = i + 1

    onProgress?.({
      phase: 'creating',
      current: i + 1,
      total: selected.length,
      chapterTitle: draft.title,
    })

    try {
      const { data: chapter } = await chaptersApi.create(seriesId, {
        titleVn: draft.title,
        chapterNumber,
        format: 'light_novel',
        ...unlockPayload(config),
      })

      onProgress?.({
        phase: 'uploading_text',
        current: i + 1,
        total: selected.length,
        chapterTitle: draft.title,
      })

      await chaptersApi.putTextContent(chapter.id, draft.content)

      onProgress?.({
        phase: 'submitting',
        current: i + 1,
        total: selected.length,
        chapterTitle: draft.title,
      })

      await chaptersApi.submit(chapter.id)
      created++
    } catch {
      failed++
    }
  }

  return { created, failed }
}
