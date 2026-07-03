'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { appApi } from '@/lib/api/app'
import {
  ChapterControl,
  saveLocalProgress,
  useChapterKeyboardNav,
  useReaderControlBar,
} from '@/components/reader/chapter-control'
import { ChapterPages, NovelReader } from '@/components/reader/chapter-pages'
import { ChapterBottomBar } from '@/components/reader/chapter-bottom-bar'
import { ReaderProgressBar } from '@/components/reader/reader-progress-bar'
import { EndChapterCta } from '@/components/reader/end-chapter-cta'
import { useAuthStore } from '@/stores/auth-store'
import { useIsAuthenticated } from '@/stores/auth-store'
import { CommentSection } from '@/components/social/comments'

export function ChapterReaderView({ chapterId }: { chapterId: string }) {
  const user = useAuthStore((s) => s.user)
  const isAuth = useIsAuthenticated()
  const controlVisible = useReaderControlBar()
  const [maxWidth, setMaxWidth] = useState(800)
  const [fontSize, setFontSize] = useState(18)
  const [showSettings, setShowSettings] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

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

  useChapterKeyboardNav(prevId, nextId)

  const handleProgress = (pageNumber: number) => {
    setCurrentPage(pageNumber)
    if (!metaQuery.data) return
    saveLocalProgress(metaQuery.data.seriesId, chapterId, pageNumber)
    if (isAuth && user) {
      appApi
        .upsertProgress({
          seriesId: metaQuery.data.seriesId,
          chapterId,
          pageNumber,
        })
        .catch(() => {})
    }
  }

  if (metaQuery.isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    )
  }

  if (metaQuery.isError || !metaQuery.data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4">
        <p className="text-muted">Không tìm thấy chương này.</p>
        <Link href="/" className="text-accent hover:underline">
          Về trang chủ
        </Link>
      </div>
    )
  }

  const chapter = metaQuery.data
  const isPreview = metaQuery.data.unlockType !== 'free'
  const format = chapter.format
  const totalPages = readQuery.data?.pages?.length ?? 0
  const nextChapter = chapters[idx + 1]

  return (
    <div className="min-h-dvh bg-background pt-12">
      <ChapterControl
        chapter={chapter}
        prevId={prevId}
        nextId={nextId}
        visible={controlVisible}
        onToggleSettings={() => setShowSettings((s) => !s)}
      />

      {totalPages > 0 && (
        <ReaderProgressBar currentPage={currentPage} totalPages={totalPages} />
      )}

      {showSettings && (
        <div className="fixed inset-x-0 top-12 z-30 border-b border-border bg-card/95 p-4 backdrop-blur-md">
          <div className="mx-auto flex max-w-md flex-col gap-3">
            {format !== 'light_novel' && format !== 'text' && (
              <label className="flex items-center justify-between text-sm">
                Chiều rộng ảnh
                <input
                  type="range"
                  min={400}
                  max={1200}
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Number(e.target.value))}
                />
              </label>
            )}
            {(format === 'light_novel' || format === 'text') && (
              <label className="flex items-center justify-between text-sm">
                Cỡ chữ
                <input
                  type="range"
                  min={14}
                  max={28}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
              </label>
            )}
          </div>
        </div>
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
        <div className="flex flex-col gap-2 p-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="mx-auto h-[60vh] w-full max-w-2xl animate-pulse bg-card" />
          ))}
        </div>
      )}

      {readQuery.data?.pages && readQuery.data.pages.length > 0 && (
        <ChapterPages
          pages={readQuery.data.pages}
          maxWidth={maxWidth}
          onPageVisible={handleProgress}
        />
      )}

      {readQuery.data?.textContent && (
        <NovelReader content={readQuery.data.textContent} fontSize={fontSize} />
      )}

      {readQuery.data?.file && (
        <div className="flex justify-center p-8">
          <a
            href={readQuery.data.file.fileUrl}
            className="rounded-full bg-accent px-6 py-2 text-sm font-medium text-background"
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
      />

      <CommentSection chapterId={chapterId} />
    </div>
  )
}
