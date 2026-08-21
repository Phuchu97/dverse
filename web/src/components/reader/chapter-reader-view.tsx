'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { MessageSquare } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import {
  useChapterKeyboardNav,
  useReaderPrefs,
  readerSurfaceStyle,
} from '@/lib/reader'
import { pagePercent } from '@/lib/progress'
import { useProgressSync } from '@/lib/hooks/use-progress-sync'
import { btnPrimarySm } from '@/lib/button-styles'
import { ChapterPages, NovelReader } from '@/components/reader/chapter-pages'
import { ChapterBottomBar } from '@/components/reader/chapter-bottom-bar'
import { ReaderProgressBar } from '@/components/reader/reader-progress-bar'
import { ReaderSettingsPanel } from '@/components/reader/reader-settings-panel'
import { EndChapterCta } from '@/components/reader/end-chapter-cta'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/error-state'
import { CommentPanel } from '@/components/social/comments'
import { useAuthStore, useIsAuthenticated } from '@/stores/auth-store'

export function ChapterReaderView({ chapterId }: { chapterId: string }) {
  const user = useAuthStore((s) => s.user)
  const isAuth = useIsAuthenticated()
  const { prefs, update } = useReaderPrefs()
  const [showSettings, setShowSettings] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [novelPercent, setNovelPercent] = useState(0)

  const metaQuery = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: () => appApi.getChapter(chapterId),
  })

  const seriesQuery = useQuery({
    queryKey: ['series-for-chapter', metaQuery.data?.seriesSlug],
    queryFn: () => appApi.getSeries(metaQuery.data!.seriesSlug!),
    enabled: !!metaQuery.data?.seriesSlug,
  })

  const readQuery = useQuery({
    queryKey: ['chapter-read', chapterId],
    queryFn: async () => {
      try {
        return await appApi.readChapter(chapterId)
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status
        if (status === 403) {
          return appApi.previewChapter(chapterId)
        }
        throw err
      }
    },
    enabled: !!metaQuery.data,
  })

  const chapters = seriesQuery.data?.chapters ?? []
  const idx = chapters.findIndex((c) => c.id === chapterId)
  const prevId = idx > 0 ? chapters[idx - 1]?.id : undefined
  const nextId = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1]?.id : undefined
  // Phải nằm trên các early return bên dưới để hook dùng được.
  const totalPages = readQuery.data?.pages?.length ?? 0

  useChapterKeyboardNav(prevId, nextId)

  const { report } = useProgressSync({
    seriesId: metaQuery.data?.seriesId,
    seriesSlug: metaQuery.data?.seriesSlug,
    chapterId,
    enabled: isAuth && !!user,
    alreadyRead: chapters.find((c) => c.id === chapterId)?.isRead ?? false,
  })

  const handlePageProgress = useCallback(
    (pageNumber: number) => {
      setCurrentPage(pageNumber)
      // Manga trước đây chỉ gửi pageNumber → server nhận percent = 0 nên mọi
      // truyện tranh luôn hiện 0%. Quy đổi ra % ngay tại đây.
      report({ pageNumber, percent: pagePercent(pageNumber, totalPages) })
    },
    [report, totalPages]
  )

  const handleNovelProgress = useCallback(
    (percent: number) => {
      setNovelPercent(percent)
      report({ percent })
    },
    [report]
  )

  if (metaQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8">
        <Skeleton className="mx-auto h-6 w-64 max-w-full" />
        <Skeleton className="mt-6 h-[60vh] w-full" />
        <Skeleton className="h-[40vh] w-full" />
      </div>
    )
  }

  if (metaQuery.isError || !metaQuery.data) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-4">
        <ErrorState
          title="Không tìm thấy chương này"
          description="Chương có thể đã bị gỡ hoặc đường dẫn không đúng."
          onRetry={() => metaQuery.refetch()}
          retrying={metaQuery.isRefetching}
        />
        <Link href="/" className="text-sm text-accent hover:underline">
          Về trang chủ
        </Link>
      </div>
    )
  }

  const chapter = metaQuery.data
  const isPreview = metaQuery.data.unlockType !== 'free'
  const format = chapter.format
  const isNovel =
    format === 'light_novel' || format === 'text' || format === 'novel'
  const hasNovelContent = Boolean(readQuery.data?.textContent)
  const nextChapter = chapters[idx + 1]
  const surfaceStyle = readerSurfaceStyle(prefs.theme)

  return (
    <div className="min-h-dvh bg-background" style={surfaceStyle}>
      {totalPages > 0 && (
        <ReaderProgressBar currentPage={currentPage} totalPages={totalPages} />
      )}

      {hasNovelContent && (
        <ReaderProgressBar mode="percent" percent={novelPercent} />
      )}

      {isPreview && (
        <div className="bg-accent-muted px-4 py-2 text-center text-sm text-accent">
          Bản xem trước —{' '}
          <Link href="/dang-nhap" className="underline">
            Đăng nhập
          </Link>{' '}
          để mở khóa đầy đủ
        </div>
      )}

      {readQuery.isLoading && (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 p-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[60vh] w-full" />
          ))}
        </div>
      )}

      {readQuery.isError && (
        <div className="mx-auto max-w-md px-4 py-16">
          <ErrorState
            title="Không tải được nội dung chương"
            onRetry={() => readQuery.refetch()}
            retrying={readQuery.isRefetching}
          />
        </div>
      )}

      {readQuery.data?.pages && readQuery.data.pages.length > 0 && (
        <ChapterPages
          pages={readQuery.data.pages}
          maxWidth={prefs.maxWidth}
          onPageVisible={handlePageProgress}
        />
      )}

      {readQuery.data?.textContent && (
        <NovelReader
          content={readQuery.data.textContent}
          fontSize={prefs.fontSize}
          lineHeight={prefs.lineHeight}
          onScrollProgress={handleNovelProgress}
        />
      )}

      {readQuery.data?.file && (
        <div className="flex justify-center p-8">
          <a
            href={readQuery.data.file.fileUrl}
            className={btnPrimarySm}
            target="_blank"
            rel="noopener noreferrer"
          >
            Tải / xem file
          </a>
        </div>
      )}

      <EndChapterCta
        nextId={nextId}
        nextNumber={nextChapter?.chapterNumber}
        nextTitle={nextChapter?.titleVn}
      />

      <div className="h-24" />

      <ChapterBottomBar
        chapters={chapters}
        currentId={chapterId}
        seriesSlug={chapter.seriesSlug}
        prevId={prevId}
        nextId={nextId}
        onToggleSettings={() => setShowSettings((s) => !s)}
        extraActions={[
          {
            icon: MessageSquare,
            label: 'Bình luận',
            onClick: () => setCommentsOpen(true),
          },
        ]}
      />

      <ReaderSettingsPanel
        open={showSettings}
        onClose={() => setShowSettings(false)}
        prefs={prefs}
        onChange={update}
        mode={isNovel ? 'novel' : 'comic'}
      />

      <CommentPanel
        chapterId={chapterId}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
      />
    </div>
  )
}
