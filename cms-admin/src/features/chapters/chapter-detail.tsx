import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, seriesApi, type Chapter } from '@/lib/api'
import {
  getContentFormatLabel,
  isImageContentFormat,
  isTextContentFormat,
} from '@/lib/content-format'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { isOneshotSeries } from '@/lib/series-type'
import { cn } from '@/lib/utils'
import { usePermission } from '@/hooks/usePermission'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { SeriesImageUploadField } from '@/features/series/components/series-image-upload-field'
import { ChapterApprovalTimeline } from './components/chapter-approval-timeline'
import { ChapterReaderContentPanel } from './components/chapter-reader-content-panel'
import { ChapterRejectDialog } from './components/chapter-reject-dialog'
import { ChapterScheduleDialog } from './components/chapter-schedule-dialog'
import { ChapterTextEditor } from './components/chapter-text-editor'
import {
  ChapterUnlockForm,
  type UnlockDraft,
} from './components/chapter-unlock-form'
import { ChapterWorkflowPanel } from './components/chapter-workflow-panel'
import { useChapterActions } from './hooks/use-chapter-actions'
import {
  canEditChapterContent,
  formatChapterDate,
  type ChapterWorkflowAction,
} from './lib/chapter-workflow'

type Props = { chapterId: string }

type ChapterEditDraft = {
  titleVn: string
  titleEn: string
  chapterNumber: string
  volumeNumber: string
  thumbnailUrl: string
  unlockType: string
  coinPrice: string
  wffDays: string
  previewPages: string
  previewPercent: string
  specialTag: string
}

function chapterToDraft(chapter: Chapter): ChapterEditDraft {
  return {
    titleVn: chapter.titleVn ?? '',
    titleEn: chapter.titleEn ?? '',
    chapterNumber: String(chapter.chapterNumber ?? ''),
    volumeNumber:
      chapter.volumeNumber != null ? String(chapter.volumeNumber) : '',
    thumbnailUrl: chapter.thumbnailUrl ?? '',
    unlockType: chapter.unlockType || 'free',
    coinPrice: String(chapter.coinPrice ?? 0),
    wffDays: chapter.wffDays != null ? String(chapter.wffDays) : '',
    previewPages:
      chapter.previewPagesCount != null
        ? String(chapter.previewPagesCount)
        : '',
    previewPercent:
      chapter.previewPercent != null ? String(chapter.previewPercent) : '',
    specialTag: chapter.specialTag ?? '',
  }
}

function isDraftDirty(
  chapter: Chapter,
  draft: ChapterEditDraft,
  chapterNumberLocked: boolean
) {
  const volume =
    chapter.volumeNumber != null ? String(chapter.volumeNumber) : ''
  const metaDirty =
    draft.titleVn !== (chapter.titleVn ?? '') ||
    draft.titleEn !== (chapter.titleEn ?? '') ||
    draft.volumeNumber !== volume ||
    (!chapterNumberLocked &&
      draft.thumbnailUrl !== (chapter.thumbnailUrl ?? '')) ||
    (!chapterNumberLocked &&
      draft.chapterNumber !== String(chapter.chapterNumber ?? ''))

  const unlockDirty =
    draft.unlockType !== (chapter.unlockType || 'free') ||
    draft.coinPrice !== String(chapter.coinPrice ?? 0) ||
    draft.wffDays !==
      (chapter.wffDays != null ? String(chapter.wffDays) : '') ||
    draft.previewPages !==
      (chapter.previewPagesCount != null
        ? String(chapter.previewPagesCount)
        : '') ||
    draft.previewPercent !==
      (chapter.previewPercent != null ? String(chapter.previewPercent) : '') ||
    draft.specialTag !== (chapter.specialTag ?? '')

  return metaDirty || unlockDirty
}

export function ChapterDetail({ chapterId }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'detail' })
  const { t: tf } = useTranslation('chapters', { keyPrefix: 'form' })
  const { t: tu } = useTranslation('chapters', { keyPrefix: 'unlockTypes' })
  const { t: tc } = useTranslation('common')
  const navigate = useNavigate()
  const { history } = useRouter()
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [draft, setDraft] = useState<ChapterEditDraft>({
    titleVn: '',
    titleEn: '',
    chapterNumber: '',
    volumeNumber: '',
    thumbnailUrl: '',
    unlockType: 'free',
    coinPrice: '0',
    wffDays: '',
    previewPages: '',
    previewPercent: '',
    specialTag: '',
  })

  const {
    data: chapter,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: async () => (await chaptersApi.get(chapterId)).data,
  })

  const { data: series } = useQuery({
    queryKey: ['series', chapter?.seriesId],
    queryFn: async () => (await seriesApi.get(chapter!.seriesId)).data,
    enabled: !!chapter?.seriesId,
  })

  const chapterNumberLocked = isOneshotSeries(series?.type)
  const canEdit = usePermission('chapter.edit')

  useEffect(() => {
    if (!chapter) return
    setDraft(chapterToDraft(chapter))
  }, [chapter])

  const actionMutation = useChapterActions({
    chapterId,
    onSuccess: () => refetch(),
  })

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      chaptersApi.patch(chapterId, data),
    onSuccess: () => {
      refetch()
      toast.success(t('updated'))
    },
    onError: () => toast.error(t('saveFailed')),
  })

  const isDirty = useMemo(() => {
    if (!chapter) return false
    return isDraftDirty(chapter, draft, chapterNumberLocked)
  }, [chapter, draft, chapterNumberLocked])

  if (isLoading || !chapter) {
    return <Skeleton className='m-8 h-96 w-full rounded-[1.75rem]' />
  }

  const isImageFormat = isImageContentFormat(series?.format ?? chapter.format)
  const isTextFormat = isTextContentFormat(series?.format ?? chapter.format)
  const formatLabel = getContentFormatLabel(series?.format ?? chapter.format)
  const editable = canEdit && canEditChapterContent(chapter.status)
  const pageCount = chapter.pages?.length ?? 0
  const oneshot = isOneshotSeries(series?.type)

  const unlockDraft: UnlockDraft = {
    unlockType: draft.unlockType,
    coinPrice: draft.coinPrice,
    wffDays: draft.wffDays,
    previewPages: draft.previewPages,
    previewPercent: draft.previewPercent,
    specialTag: draft.specialTag,
  }

  const handleWorkflowAction = (action: ChapterWorkflowAction) => {
    actionMutation.mutate({ action })
  }

  const saveChanges = () => {
    if (!editable || !isDirty) return

    const payload: Record<string, unknown> = {
      titleVn: draft.titleVn.trim(),
      titleEn: draft.titleEn.trim() || null,
      volumeNumber: draft.volumeNumber
        ? parseInt(draft.volumeNumber, 10)
        : null,
      unlockType: draft.unlockType,
      coinPrice: parseInt(draft.coinPrice, 10) || 0,
      wffDays: draft.wffDays ? parseInt(draft.wffDays, 10) : null,
      previewPagesCount:
        isImageFormat && draft.previewPages
          ? parseInt(draft.previewPages, 10)
          : null,
      previewPercent: null,
      specialTag: draft.specialTag || null,
    }

    if (!chapterNumberLocked) {
      payload.thumbnailUrl = draft.thumbnailUrl || null
    }

    if (!chapterNumberLocked) {
      const chapterNumber = parseInt(draft.chapterNumber, 10)
      if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
        toast.error(t('chapterNumberMin'))
        return
      }
      payload.chapterNumber = chapterNumber
    }

    saveMutation.mutate(payload)
  }

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='w-fit'
          onClick={() => {
            if (window.history.length > 1) {
              history.go(-1)
              return
            }
            navigate({
              to: oneshot
                ? '/series/$seriesId/edit'
                : '/series/$seriesId/chapters',
              params: { seriesId: chapter.seriesId },
            })
          }}
        >
          <ArrowLeftIcon className='me-1 h-4 w-4' />
          {tc('goBack')}
        </Button>

        <CmsPageHeader
          title={
            chapter.titleVn ||
            t('titleFallback', { number: chapter.chapterNumber })
          }
          description={t('description', {
            format: formatLabel,
            count: pageCount,
            date: formatChapterDate(chapter.createdAt),
          })}
        />

        <ChapterWorkflowPanel
          chapter={chapter}
          loading={actionMutation.isPending}
          onAction={handleWorkflowAction}
          onSchedule={() => setScheduleOpen(true)}
          onReject={() => setRejectOpen(true)}
          showSave={editable}
          saveDisabled={!isDirty}
          savePending={saveMutation.isPending}
          onSave={saveChanges}
        />

        {!editable && (
          <BezelCard
            padding='sm'
            innerClassName='text-sm text-muted-foreground'
          >
            {chapter.status === 'scheduled'
              ? t('lockedScheduled')
              : t('lockedLive')}
          </BezelCard>
        )}

        <div className='grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-6'>
          <div
            className={cn(
              'grid gap-4',
              chapterNumberLocked ? 'lg:col-span-12' : 'lg:col-span-8'
            )}
          >
            <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
              <h3 className='mb-4 text-sm font-semibold tracking-tight'>
                {t('metadata')}
              </h3>
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='grid gap-2'>
                  <Label>{tf('titleVn')}</Label>
                  <Input
                    value={draft.titleVn}
                    disabled={!editable}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, titleVn: e.target.value }))
                    }
                  />
                </div>
                <div className='grid gap-2'>
                  <Label>{tf('titleEn')}</Label>
                  <Input
                    value={draft.titleEn}
                    disabled={!editable}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, titleEn: e.target.value }))
                    }
                  />
                </div>
                <div className='grid gap-2'>
                  <Label>{t('chapterNumber')}</Label>
                  <Input
                    type='number'
                    value={draft.chapterNumber}
                    disabled={!editable || chapterNumberLocked}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        chapterNumber: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className='grid gap-2'>
                  <Label>{tf('volume')}</Label>
                  <Input
                    type='number'
                    value={draft.volumeNumber}
                    disabled={!editable}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        volumeNumber: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className='grid gap-2 sm:col-span-2'>
                  <Label>{t('format')}</Label>
                  <p className='flex h-10 items-center text-sm text-muted-foreground'>
                    {formatLabel}
                  </p>
                </div>
              </div>
            </BezelCard>

            {editable ? (
              <ChapterUnlockForm
                draft={unlockDraft}
                disabled={!editable}
                contentFormat={isTextFormat ? 'light_novel' : 'manga'}
                onChange={(patch) =>
                  setDraft((prev) => ({ ...prev, ...patch }))
                }
              />
            ) : (
              <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
                <h3 className='mb-2 text-sm font-semibold tracking-tight'>
                  {t('unlockSettings')}
                </h3>
                <p className='text-sm text-muted-foreground'>
                  {tu(
                    chapter.unlockType as
                      | 'free'
                      | 'coin'
                      | 'wff'
                      | 'ticket'
                      | 'locked'
                      | 'vip',
                    {
                      defaultValue: chapter.unlockType,
                    }
                  )}
                  {chapter.coinPrice
                    ? ` · ${t('coinsSuffix', { count: chapter.coinPrice })}`
                    : ''}
                </p>
              </BezelCard>
            )}

            {isTextFormat && editable && (
              <ChapterTextEditor
                chapterId={chapterId}
                allowDocumentImport={oneshot}
              />
            )}
            {isTextFormat && !editable && (
              <BezelCard
                padding='sm'
                innerClassName='p-4 text-sm text-muted-foreground'
              >
                {t('textLocked')}
              </BezelCard>
            )}

            <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
              <h3 className='mb-3 text-sm font-semibold tracking-tight'>
                {t('publication')}
              </h3>
              <dl className='grid gap-3 sm:grid-cols-2'>
                <div className='rounded-xl bg-muted/30 px-3 py-2.5'>
                  <dt className='text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                    {t('scheduledAt')}
                  </dt>
                  <dd className='mt-1 font-mono text-sm tabular-nums'>
                    {formatChapterDate(chapter.scheduledAt)}
                  </dd>
                </div>
                <div className='rounded-xl bg-muted/30 px-3 py-2.5'>
                  <dt className='text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                    {t('publishedAt')}
                  </dt>
                  <dd className='mt-1 font-mono text-sm tabular-nums'>
                    {formatChapterDate(chapter.publishedAt)}
                  </dd>
                </div>
              </dl>
            </BezelCard>

            {isImageFormat && (
              <ChapterReaderContentPanel
                chapterId={chapterId}
                editable={editable}
                onUpdated={() => refetch()}
              />
            )}
            <ChapterApprovalTimeline chapterId={chapterId} />
          </div>

          {!chapterNumberLocked && (
            <aside className='lg:sticky lg:top-24 lg:col-span-4 lg:self-start'>
              <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
                <SeriesImageUploadField
                  label={tf('thumbnail')}
                  description={t('thumbnailDesc')}
                  value={draft.thumbnailUrl}
                  onChange={(url) =>
                    setDraft((prev) => ({ ...prev, thumbnailUrl: url }))
                  }
                  aspect='portrait'
                  embedded
                  fill
                  disabled={!editable}
                />
              </BezelCard>
            </aside>
          )}
        </div>
      </Main>

      <ChapterScheduleDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        loading={actionMutation.isPending}
        onConfirm={(at) => {
          actionMutation.mutate({ action: 'schedule', payload: at })
          setScheduleOpen(false)
        }}
      />
      <ChapterRejectDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        loading={actionMutation.isPending}
        onConfirm={(reason) => {
          actionMutation.mutate({ action: 'reject', payload: reason })
          setRejectOpen(false)
        }}
      />
    </>
  )
}
