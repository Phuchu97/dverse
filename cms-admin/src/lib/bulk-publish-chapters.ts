import { chaptersApi } from '@/lib/api/chapters'
import { canBulkPublish } from '@/features/chapters/lib/chapter-workflow'

const BATCH_SIZE = 25

export type BulkPublishProgress = {
  current: number
  total: number
}

export async function bulkPublishChaptersInSeries(
  seriesId: string,
  options: {
    all?: boolean
    chapterIds?: string[]
    totalCount?: number
  },
  onProgress?: (progress: BulkPublishProgress) => void
): Promise<{ published: number; skipped: number; failed: number }> {
  let ids = options.chapterIds ?? []

  if (options.all) {
    ids = []
    const perPage = 100
    let page = 1
    let total = options.totalCount ?? Number.POSITIVE_INFINITY

    while (ids.length < total) {
      const { data } = await chaptersApi.listBySeries(seriesId, {
        page,
        perPage,
      })
      ids.push(
        ...data.items
          .filter((chapter) => canBulkPublish(chapter.status))
          .map((chapter) => chapter.id)
      )
      total = data.total
      if (data.items.length < perPage) break
      page++
    }
  }

  const result = { published: 0, skipped: 0, failed: 0 }
  const total = ids.length

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE)
    const { data } = await chaptersApi.bulkPublish(seriesId, {
      chapterIds: batch,
    })
    result.published += data.published
    result.skipped += data.skipped
    result.failed += data.failed
    onProgress?.({ current: Math.min(i + BATCH_SIZE, total), total })
  }

  return result
}
