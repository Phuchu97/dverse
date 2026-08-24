'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Flag, List, MessageCircle, Settings2 } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { useChapterKeyboardNav, useReaderPrefs, readerSurfaceStyle } from '@/lib/reader'
import { pagePercent } from '@/lib/progress'
import { useProgressSync } from '@/lib/hooks/use-progress-sync'
import { useScrollHide } from '@/lib/hooks/use-scroll-hide'
import { btnPrimarySm } from '@/lib/button-styles'
import { ChapterPages, NovelReader } from '@/components/reader/chapter-pages'
import { ChapterPickerSheet } from '@/components/reader/chapter-picker-sheet'
import { EndChapterCta } from '@/components/reader/end-chapter-cta'
import { ReaderActionRail } from '@/components/reader/reader-action-rail'
import { ReaderBottomBar } from '@/components/reader/reader-bottom-bar'
import { ReaderScrollTopFab } from '@/components/reader/reader-scroll-top-fab'
import { ReaderSettingsPanel } from '@/components/reader/reader-settings-panel'
import { ReaderTopBar } from '@/components/reader/reader-top-bar'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/error-state'
import { toast } from '@/components/ui/toast'
import { CommentPanel } from '@/components/social/comments'
import { ReportDialog } from '@/components/social/report-dialog'
import { useGuestGate, GuestGateDialog } from '@/components/auth/guest-gate'
import { useAuthStore, useIsAuthenticated } from '@/stores/auth-store'

export function ChapterReaderView({ chapterId }: { chapterId: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isAuth = useIsAuthenticated()
  const { prefs, update } = useReaderPrefs()
  const { open: gateOpen, setOpen: setGateOpen, requireAuth } = useGuestGate()

  const [showSettings, setShowSettings] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [novelPercent, setNovelPercent] = useState(0)

  const chromeHidden = useScrollHide()

  /**
   * Một request duy nhất lo cả chrome: tên truyện, vị trí chương, chương
   * trước/sau, trạng thái theo dõi. Trước đây reader phải tải cả series detail
   * (413 KB với bộ 1989 chương) chỉ để biết mấy thứ này.
   */
  const metaQuery = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: () => appApi.getChapter(chapterId),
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

  const meta = metaQuery.data
  const prevId = meta?.prevChapterId
  const nextId = meta?.nextChapterId
  const totalPages = readQuery.data?.pages?.length ?? 0

  useChapterKeyboardNav(prevId, nextId)

  const { report } = useProgressSync({
    seriesId: meta?.seriesId,
    seriesSlug: meta?.seriesSlug,
    chapterId,
    enabled: isAuth && !!user,
    alreadyRead: meta?.userState?.isRead ?? false,
  })

  const handlePageProgress = useCallback(
    (pageNumber: number) => {
      setCurrentPage(pageNumber)
      report({ pageNumber, percent: pagePercent(pageNumber, totalPages) })
    },
    [report, totalPages],
  )

  const handleNovelProgress = useCallback(
    (percent: number) => {
      setNovelPercent(percent)
      report({ percent })
    },
    [report],
  )

  const followMutation = useMutation({
    mutationFn: (follow: boolean) =>
      follow ? appApi.followSeries(meta!.seriesId) : appApi.unfollowSeries(meta!.seriesId),
    onSuccess: (_res, follow) => {
      queryClient.invalidateQueries({ queryKey: ['chapter', chapterId] })
      queryClient.invalidateQueries({ queryKey: ['following'] })
      toast.success(follow ? 'Đang theo dõi truyện' : 'Đã bỏ theo dõi')
    },
    onError: () => toast.error('Không cập nhật được theo dõi. Thử lại sau.'),
  })

  const goToChapter = useCallback(
    (id: string) => {
      if (id !== chapterId) router.push(`/chuong/${id}`)
    },
    [chapterId, router],
  )

  const isFollowed = meta?.userState?.isFollowed ?? false

  const railActions = useMemo(
    () => [
      {
        icon: Bookmark,
        label: 'Theo dõi',
        active: isFollowed,
        onClick: () => requireAuth(() => followMutation.mutate(!isFollowed)),
      },
      {
        icon: MessageCircle,
        label: 'Bình luận',
        onClick: () => setCommentsOpen(true),
      },
      { icon: List, label: 'Chương', onClick: () => setChaptersOpen(true) },
      {
        icon: Settings2,
        label: 'Cài đặt',
        onClick: () => setShowSettings((s) => !s),
      },
      {
        icon: Flag,
        label: 'Báo lỗi',
        onClick: () => requireAuth(() => setReportOpen(true)),
      },
    ],
    [followMutation, isFollowed, requireAuth],
  )

  if (metaQuery.isLoading) {
    return (
      <div className='min-h-dvh bg-background'>
        <div className='h-[var(--header-height)] border-b border-border/40' />
        <div className='mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-6'>
          <Skeleton className='mx-auto h-5 w-64 max-w-full rounded' />
          <Skeleton className='mt-4 aspect-[2/3] w-full rounded-lg' />
          <Skeleton className='aspect-[2/3] w-full rounded-lg' />
        </div>
      </div>
    )
  }

  if (metaQuery.isError || !meta) {
    return (
      <div className='flex min-h-[60vh] flex-col items-center justify-center gap-4 p-4'>
        <ErrorState
          title='Không tìm thấy chương này'
          description='Chương có thể đã bị gỡ hoặc đường dẫn không đúng.'
          onRetry={() => metaQuery.refetch()}
          retrying={metaQuery.isRefetching}
        />
        <Link href='/' className='text-sm text-accent hover:underline'>
          Về trang chủ
        </Link>
      </div>
    )
  }

  const isPreview = meta.unlockType !== 'free'
  const isNovel = meta.format === 'light_novel' || meta.format === 'text' || meta.format === 'novel'
  const hasNovelContent = Boolean(readQuery.data?.textContent)
  const surfaceStyle = readerSurfaceStyle(prefs.theme)

  // Một con số tiến độ cho cả hai định dạng — hairline trên top bar dùng nó.
  const chapterPercent = hasNovelContent ? novelPercent : pagePercent(currentPage, totalPages)

  return (
    <div className='min-h-dvh bg-background'>
      <ReaderTopBar
        seriesTitle={meta.series?.titleVn ?? meta.seriesTitle}
        seriesSlug={meta.seriesSlug}
        chapterNumber={meta.chapterNumber}
        chapterTitle={meta.titleVn}
        percent={chapterPercent}
        hidden={chromeHidden}
      />

      {/* Chừa chỗ cho top bar cố định */}
      <div className='h-[var(--header-height)]' aria-hidden />

      {/*
        Theme đọc (sáng / tối / sepia) chỉ tô vùng NỘI DUNG, không tô cả reader.
        Trước đây style này nằm ở thẻ ngoài cùng nên mọi overlay (popup chọn
        chương, cài đặt, bình luận) thừa hưởng luôn màu chữ của theme đọc —
        chọn theme sáng là tiêu đề popup thành chữ tối trên nền tối, mất hút.
      */}
      <div style={surfaceStyle}>
        {isPreview && (
          <div className='bg-accent-muted px-4 py-2 text-center text-sm text-accent'>
            Bản xem trước —{' '}
            <Link href='/dang-nhap' className='underline'>
              Đăng nhập
            </Link>{' '}
            để mở khóa đầy đủ
          </div>
        )}

        {readQuery.isLoading && (
          <div className='mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-4'>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className='aspect-[2/3] w-full rounded-lg' />
            ))}
          </div>
        )}

        {readQuery.isError && (
          <div className='mx-auto max-w-md px-4 py-16'>
            <ErrorState
              title='Không tải được nội dung chương'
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
          <div className='flex justify-center p-8'>
            <a
              href={readQuery.data.file.fileUrl}
              className={btnPrimarySm}
              target='_blank'
              rel='noopener noreferrer'
            >
              Tải / xem file
            </a>
          </div>
        )}

        <EndChapterCta nextId={nextId} nextNumber={meta.chapterNumber + 1} />

        {/* Chừa chỗ cho bottom bar cố định */}
        <div className='h-20' aria-hidden />
      </div>

      <ReaderActionRail actions={railActions} hidden={chaptersOpen || commentsOpen} />

      <ReaderScrollTopFab hidden={chaptersOpen || commentsOpen} />

      <ReaderBottomBar
        chapterNumber={meta.chapterNumber}
        chapterIndex={meta.chapterIndex}
        totalChapters={meta.totalChapters}
        prevId={prevId}
        nextId={nextId}
        onNavigate={goToChapter}
        onOpenChapters={() => setChaptersOpen(true)}
        hidden={chromeHidden}
      />

      {meta.seriesSlug && (
        <ChapterPickerSheet
          open={chaptersOpen}
          onClose={() => setChaptersOpen(false)}
          seriesSlug={meta.seriesSlug}
          series={meta.series}
          currentChapterId={chapterId}
          currentIndex={meta.chapterIndex}
          totalChapters={meta.totalChapters ?? 0}
          onSelect={goToChapter}
        />
      )}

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

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType='chapter'
        entityId={chapterId}
      />

      <GuestGateDialog open={gateOpen} onClose={() => setGateOpen(false)} />
    </div>
  )
}
