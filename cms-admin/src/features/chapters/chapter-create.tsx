import { useRef, useState, useEffect, useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { ArrowLeftIcon, UploadIcon } from '@radix-ui/react-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  CircleHelp,
  Columns2,
  GripVerticalIcon,
  Rows3,
  Trash2,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi, seriesApi } from '@/lib/api'
import {
  getContentFormatLabel,
  isImageContentFormat,
  isTextContentFormat,
} from '@/lib/content-format'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import {
  ONESHOT_DOCUMENT_ACCEPT,
  importOneshotDocument,
} from '@/lib/import-oneshot-document'
import { isOneshotSeries } from '@/lib/series-type'
import { cn } from '@/lib/utils'
import {
  DateTimePicker,
  parseLocalDatetime,
  toLocalDatetime,
} from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { SeriesImageUploadField } from '@/features/series/components/series-image-upload-field'

type ChapterFormValues = {
  chapterNumber: number
  titleVn: string
  titleEn?: string
  volumeNumber?: number | null
  thumbnailUrl?: string
  unlockType: 'free' | 'coin' | 'wff' | 'ticket' | 'locked' | 'vip'
  coinPrice?: number
  wffDays?: number | null
  previewPagesCount?: number | null
  previewPercent?: number | null
  specialTag?: string
  scheduledAt?: string
}

type Props = {
  seriesId: string
  existingChapterId?: string
}

type LocalImageFile = {
  id: string
  file: File
  previewUrl: string
}

function RequiredMark() {
  return (
    <span className='ms-1 text-destructive' aria-hidden='true'>
      *
    </span>
  )
}

function StepBadge({ step, label }: { step: number; label: string }) {
  return (
    <div className='mb-4 flex items-center gap-3'>
      <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] font-mono text-xs font-semibold tabular-nums'>
        {step}
      </span>
      <h3 className='text-sm font-semibold tracking-tight'>{label}</h3>
    </div>
  )
}

function SortableUploadItem({
  item,
  index,
  layoutMode,
  onRemove,
}: {
  item: LocalImageFile
  index: number
  layoutMode: 'vertical' | 'horizontal'
  onRemove: (id: string) => void
}) {
  const { t } = useTranslation('chapters', { keyPrefix: 'create' })
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({
      id: item.id,
    })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'rounded-xl bg-muted/40 p-3 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
        layoutMode === 'vertical' ? 'mx-auto w-[220px]' : 'w-[220px] shrink-0'
      )}
    >
      <div className='mb-2 flex items-center gap-2'>
        <button
          type='button'
          className='cursor-grab touch-none text-muted-foreground'
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon className='h-4 w-4' />
        </button>
        <p className='font-mono text-xs text-muted-foreground tabular-nums'>
          #{index + 1}
        </p>
        <div className='min-w-0 flex-1'>
          <p className='truncate text-sm'>{item.file.name}</p>
        </div>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='h-8 w-8 text-muted-foreground hover:text-destructive'
          onClick={() => onRemove(item.id)}
          aria-label={t('removeImage')}
        >
          <Trash2 className='h-4 w-4' />
        </Button>
      </div>
      <div
        className={cn(
          'mx-auto h-[220px] w-full overflow-hidden rounded-lg border border-foreground/10 bg-background/30 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]'
        )}
      >
        <img
          src={item.previewUrl}
          alt={item.file.name}
          className='block h-full w-full object-contain'
        />
      </div>
    </li>
  )
}

export function ChapterCreate({ seriesId, existingChapterId }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'create' })
  const { t: tf } = useTranslation('chapters', { keyPrefix: 'form' })
  const { t: tu } = useTranslation('chapters', { keyPrefix: 'unlockTypes' })
  const { t: ts } = useTranslation('chapters', { keyPrefix: 'specialTags' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const { t: tr } = useTranslation('chapters', { keyPrefix: 'reader' })
  const { t: tc } = useTranslation('common')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [imageFiles, setImageFiles] = useState<LocalImageFile[]>([])
  const [previewLayoutMode, setPreviewLayoutMode] = useState<
    'vertical' | 'horizontal'
  >('vertical')
  const [textContent, setTextContent] = useState('')
  const isCompleting = !!existingChapterId
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const { data: series, isLoading: seriesLoading } = useQuery({
    queryKey: ['series', seriesId],
    queryFn: async () => (await seriesApi.get(seriesId)).data,
  })

  const { data: summary } = useQuery({
    queryKey: ['series-summary', seriesId],
    queryFn: async () => (await seriesApi.summary(seriesId)).data,
    enabled: !existingChapterId,
    retry: false,
  })

  const { data: existingChapter, isLoading: chapterLoading } = useQuery({
    queryKey: ['chapter', existingChapterId],
    queryFn: async () => (await chaptersApi.get(existingChapterId!)).data,
    enabled: !!existingChapterId,
  })

  const { data: existingText } = useQuery({
    queryKey: ['chapter-text', existingChapterId],
    queryFn: async () =>
      (await chaptersApi.getTextContent(existingChapterId!)).data,
    enabled: !!existingChapterId && isTextContentFormat(series?.format),
  })

  const nextChapterNumber = Number(summary?.chapterCount ?? 0) + 1
  const oneshot = isOneshotSeries(series?.type)
  const format = series?.format ?? 'manga'
  const isImageFormat = isImageContentFormat(format)
  const isTextFormat = isTextContentFormat(format)

  const chapterFormSchema = useMemo(
    () =>
      z.object({
        chapterNumber: z.number().int().min(1, tf('chapterOrderRequired')),
        titleVn: z.string().min(1, tf('titleVnRequired')),
        titleEn: z.string().optional(),
        volumeNumber: z.number().int().optional().nullable(),
        thumbnailUrl: z.string().optional(),
        unlockType: z.enum(['free', 'coin', 'wff', 'ticket', 'locked', 'vip']),
        coinPrice: z.number().min(0).optional(),
        wffDays: z.number().int().optional().nullable(),
        previewPagesCount: z.number().int().optional().nullable(),
        previewPercent: z.number().optional().nullable(),
        specialTag: z.string().optional(),
        scheduledAt: z.string().optional(),
      }),
    [tf]
  )

  const form = useForm<ChapterFormValues>({
    resolver: zodResolver(chapterFormSchema),
    defaultValues: {
      chapterNumber: nextChapterNumber,
      titleVn: '',
      titleEn: '',
      volumeNumber: null,
      thumbnailUrl: '',
      unlockType: 'free',
      coinPrice: 0,
      wffDays: null,
      previewPagesCount: null,
      previewPercent: null,
      specialTag: '',
      scheduledAt: '',
    },
  })

  useEffect(() => {
    if (existingChapter) {
      form.reset({
        chapterNumber: existingChapter.chapterNumber,
        titleVn: existingChapter.titleVn ?? '',
        titleEn: existingChapter.titleEn ?? '',
        volumeNumber: existingChapter.volumeNumber ?? null,
        thumbnailUrl: existingChapter.thumbnailUrl ?? '',
        unlockType:
          (existingChapter.unlockType as ChapterFormValues['unlockType']) ??
          'free',
        coinPrice: existingChapter.coinPrice ?? 0,
        wffDays: existingChapter.wffDays ?? null,
        previewPagesCount: existingChapter.previewPagesCount ?? null,
        previewPercent: existingChapter.previewPercent ?? null,
        specialTag: existingChapter.specialTag ?? '',
        scheduledAt: '',
      })
    } else if (summary != null) {
      form.setValue('chapterNumber', nextChapterNumber)
    }
  }, [existingChapter, summary, nextChapterNumber, form])

  useEffect(() => {
    if (existingText?.content) {
      setTextContent(existingText.content)
    }
  }, [existingText])

  const unlockType = form.watch('unlockType')

  const hasContent = isImageFormat
    ? imageFiles.length > 0 || (existingChapter?.pages?.length ?? 0) > 0
    : textContent.trim().length > 0

  const saveMutation = useMutation({
    mutationFn: async ({
      values,
      submitForReview,
    }: {
      values: ChapterFormValues
      submitForReview: boolean
    }) => {
      const payload = {
        chapterNumber: values.chapterNumber,
        titleVn: values.titleVn,
        titleEn: values.titleEn || undefined,
        volumeNumber: values.volumeNumber ?? undefined,
        ...(oneshot ? {} : { thumbnailUrl: values.thumbnailUrl || undefined }),
        format,
        unlockType: values.unlockType,
        coinPrice: values.coinPrice ?? 0,
        wffDays: values.wffDays ?? undefined,
        previewPagesCount: values.previewPagesCount ?? undefined,
        previewPercent: undefined,
      }

      let chapterId = existingChapterId

      if (isCompleting && chapterId) {
        await chaptersApi.patch(chapterId, {
          ...payload,
          ...(oneshot ? {} : { thumbnailUrl: values.thumbnailUrl || null }),
          specialTag: values.specialTag || null,
        })
      } else {
        const created = await chaptersApi.create(seriesId, payload)
        chapterId = created.data.id
        if (values.specialTag) {
          await chaptersApi.patch(chapterId, {
            specialTag: values.specialTag || null,
          })
        }
      }

      if (isImageFormat && imageFiles.length > 0) {
        const uploadRes = await chaptersApi.uploadPages(
          chapterId,
          imageFiles.map((item) => item.file)
        )
        const uploaded = uploadRes.data.pages?.length ?? 0
        const warnings = uploadRes.data.warnings ?? []
        if (uploaded < imageFiles.length) {
          throw new Error(
            warnings[0] ??
              t('uploadPartial', { uploaded, total: imageFiles.length })
          )
        }
        if (warnings.length > 0) {
          console.warn('Page upload warnings:', warnings)
        }
      }
      if (isTextFormat && textContent.trim()) {
        await chaptersApi.putTextContent(chapterId, textContent)
      }

      if (submitForReview) {
        await chaptersApi.submit(chapterId)
      }

      return chapterId
    },
    onSuccess: (chapterId, { submitForReview }) => {
      toast.success(
        submitForReview ? t('savedAndSubmitted') : t('savedAsDraft')
      )
      navigate({ to: '/chapters/$chapterId', params: { chapterId } })
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : t('saveFailed')
      toast.error(message)
    },
  })

  const addImageFiles = (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (!list.length) {
      toast.error(tt('selectImages'))
      return
    }
    setImageFiles((prev) => [
      ...prev,
      ...list.map((file) => ({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ])
  }

  const removeImageFile = (id: string) => {
    setImageFiles((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((item) => item.id !== id)
    })
  }

  const handleUploadDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setImageFiles((prev) => {
      const oldIndex = prev.findIndex((item) => item.id === active.id)
      const newIndex = prev.findIndex((item) => item.id === over.id)
      if (oldIndex < 0 || newIndex < 0) return prev
      return arrayMove(prev, oldIndex, newIndex)
    })
  }

  const importTextFile = async (file: File) => {
    try {
      const text = oneshot
        ? await importOneshotDocument(file)
        : await file.text()
      setTextContent(text)
      toast.success(tt('importSuccess', { name: file.name }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tt('importFailed'))
    }
  }

  const onSubmit = (values: ChapterFormValues, submitForReview: boolean) => {
    if (submitForReview && !hasContent) {
      toast.error(
        isImageFormat ? t('uploadBeforeSubmit') : t('textBeforeSubmit')
      )
      return
    }
    if (!values.titleVn.trim()) {
      form.setError('titleVn', { message: tf('titleVnRequired') })
      return
    }
    saveMutation.mutate({ values, submitForReview })
  }

  // Revoke local object URLs when leaving the page.
  useEffect(() => {
    return () => {
      imageFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    }
  }, [imageFiles])

  if (seriesLoading || chapterLoading) {
    return <Skeleton className='m-8 h-96 w-full rounded-[1.75rem]' />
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
        className='mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <Button variant='ghost' size='sm' className='w-fit' asChild>
          <Link to='/series/$seriesId/chapters' params={{ seriesId }}>
            <ArrowLeftIcon className='me-1 h-4 w-4' />
            {t('backToChapters')}
          </Link>
        </Button>

        <CmsPageHeader
          title={isCompleting ? t('titleComplete') : t('titleCreate')}
          description={
            series
              ? t('descriptionWithSeries', {
                  title: series.titleVn,
                  format: getContentFormatLabel(format),
                })
              : t('descriptionDefault')
          }
        />

        <Form {...form}>
          <form className='space-y-6'>
            <BezelCard>
              <StepBadge step={1} label={t('stepInfo')} />
              <div className='grid gap-4 sm:grid-cols-2'>
                <FormField
                  control={form.control}
                  name='chapterNumber'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {tf('chapterOrder')}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min={1}
                          disabled={oneshot}
                          {...field}
                          onChange={(e) =>
                            field.onChange(parseInt(e.target.value, 10))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='volumeNumber'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{tf('volume')}</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          min={1}
                          value={field.value ?? ''}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value
                                ? parseInt(e.target.value, 10)
                                : null
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='titleVn'
                  render={({ field }) => (
                    <FormItem className='sm:col-span-2'>
                      <FormLabel>
                        {tf('titleVn')}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={tf('titleVnPlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='titleEn'
                  render={({ field }) => (
                    <FormItem className='sm:col-span-2'>
                      <FormLabel>{tf('titleEn')}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={tf('titleEnPlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!oneshot && (
                  <FormField
                    control={form.control}
                    name='thumbnailUrl'
                    render={({ field }) => (
                      <FormItem className='sm:col-span-2'>
                        <FormControl>
                          <SeriesImageUploadField
                            label={tf('thumbnail')}
                            description={tf('thumbnailDescCreate')}
                            value={field.value ?? ''}
                            onChange={field.onChange}
                            aspect='portrait'
                            embedded
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </BezelCard>

            <BezelCard>
              <StepBadge
                step={2}
                label={
                  isImageFormat ? t('stepUploadPages') : t('stepChapterText')
                }
              />
              {isImageFormat ? (
                <div className='space-y-4'>
                  <p className='text-xs text-muted-foreground'>
                    <span className='text-destructive'>*</span>{' '}
                    {t('contentRequiredHint')}
                  </p>
                  <div
                    role='button'
                    tabIndex={0}
                    className={cn(
                      'cursor-pointer rounded-2xl border border-dashed border-foreground/15 p-10 text-center',
                      'transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                      'hover:bg-foreground/[0.03] active:scale-[0.99]'
                    )}
                    onClick={() => fileRef.current?.click()}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && fileRef.current?.click()
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (e.dataTransfer.files.length)
                        addImageFiles(e.dataTransfer.files)
                    }}
                  >
                    <UploadIcon className='mx-auto mb-2 h-8 w-8 text-muted-foreground' />
                    <p className='text-sm font-medium'>{t('dragDropImages')}</p>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {t('pagesUploadOnSave')}
                    </p>
                  </div>
                  <input
                    ref={fileRef}
                    type='file'
                    accept='image/*'
                    multiple
                    className='hidden'
                    onChange={(e) =>
                      e.target.files?.length && addImageFiles(e.target.files)
                    }
                  />
                  {imageFiles.length > 0 && (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleUploadDragEnd}
                    >
                      <SortableContext
                        items={imageFiles.map((item) => item.id)}
                        strategy={
                          previewLayoutMode === 'vertical'
                            ? verticalListSortingStrategy
                            : horizontalListSortingStrategy
                        }
                      >
                        <div className='space-y-3'>
                          <div className='flex items-center justify-between gap-3'>
                            <p className='text-xs text-muted-foreground'>
                              {t('readerPreviewMode')}
                            </p>
                            <div className='inline-flex rounded-full bg-muted/40 p-1'>
                              <Button
                                type='button'
                                variant={
                                  previewLayoutMode === 'vertical'
                                    ? 'default'
                                    : 'ghost'
                                }
                                size='icon'
                                className='h-8 w-8'
                                onClick={() => setPreviewLayoutMode('vertical')}
                                aria-label={tr('verticalReading')}
                              >
                                <Rows3 className='h-4 w-4' />
                              </Button>
                              <Button
                                type='button'
                                variant={
                                  previewLayoutMode === 'horizontal'
                                    ? 'default'
                                    : 'ghost'
                                }
                                size='icon'
                                className='h-8 w-8'
                                onClick={() =>
                                  setPreviewLayoutMode('horizontal')
                                }
                                aria-label={tr('horizontalReading')}
                              >
                                <Columns2 className='h-4 w-4' />
                              </Button>
                            </div>
                          </div>
                          <div
                            className={cn(
                              'rounded-2xl border border-foreground/10 bg-background/30 p-3 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                              previewLayoutMode === 'vertical'
                                ? 'max-h-[980px] overflow-y-auto'
                                : 'overflow-x-auto overflow-y-hidden scroll-smooth'
                            )}
                          >
                            <ul
                              className={cn(
                                'gap-3 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]',
                                previewLayoutMode === 'vertical'
                                  ? 'mx-auto grid max-w-2xl grid-cols-1'
                                  : 'flex w-max min-w-full pb-1'
                              )}
                            >
                              {imageFiles.map((item, index) => (
                                <SortableUploadItem
                                  key={item.id}
                                  item={item}
                                  index={index}
                                  layoutMode={previewLayoutMode}
                                  onRemove={removeImageFile}
                                />
                              ))}
                            </ul>
                          </div>
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                  {isCompleting &&
                    (existingChapter?.pages?.length ?? 0) > 0 && (
                      <p className='text-xs text-muted-foreground'>
                        {t('existingPagesKept', {
                          count: existingChapter?.pages?.length ?? 0,
                        })}
                      </p>
                    )}
                </div>
              ) : (
                <div className='space-y-3'>
                  <div className='flex items-center justify-between'>
                    <p className='text-xs text-muted-foreground'>
                      {oneshot
                        ? t('pasteOrImportOneshot')
                        : t('pasteOrImportTxt')}
                    </p>
                    <label className='cursor-pointer text-xs text-primary hover:underline'>
                      {t('importFile')}
                      <input
                        type='file'
                        accept={
                          oneshot ? ONESHOT_DOCUMENT_ACCEPT : '.txt,text/plain'
                        }
                        className='hidden'
                        onChange={(e) =>
                          e.target.files?.[0] &&
                          importTextFile(e.target.files[0])
                        }
                      />
                    </label>
                  </div>
                  <Textarea
                    className='min-h-[280px] font-mono text-sm leading-relaxed'
                    value={textContent}
                    onChange={(e) => setTextContent(e.target.value)}
                    placeholder={t('textPlaceholder')}
                  />
                </div>
              )}
            </BezelCard>

            <BezelCard>
              <StepBadge step={3} label={t('stepAccess')} />
              <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                <FormField
                  control={form.control}
                  name='unlockType'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {tf('accessType')}
                        <RequiredMark />
                      </FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='free'>{tu('free')}</SelectItem>
                          <SelectItem value='coin'>{tu('coin')}</SelectItem>
                          <SelectItem value='wff'>{tu('wff')}</SelectItem>
                          <SelectItem value='ticket'>{tu('ticket')}</SelectItem>
                          <SelectItem value='locked'>{tu('locked')}</SelectItem>
                          <SelectItem value='vip'>{tu('vip')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {unlockType === 'coin' && (
                  <FormField
                    control={form.control}
                    name='coinPrice'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{tf('coinPrice')}</FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min={0}
                            className='w-full'
                            value={field.value ?? 0}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10) || 0)
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {unlockType === 'wff' && (
                  <FormField
                    control={form.control}
                    name='wffDays'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{tf('wffDays')}</FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min={1}
                            className='w-full'
                            value={field.value ?? ''}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value
                                  ? parseInt(e.target.value, 10)
                                  : null
                              )
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {isImageFormat && (
                  <FormField
                    control={form.control}
                    name='previewPagesCount'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{tf('previewPages')}</FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min={0}
                            className='w-full'
                            value={field.value ?? ''}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value
                                  ? parseInt(e.target.value, 10)
                                  : null
                              )
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name='specialTag'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{tf('specialTag')}</FormLabel>
                      <Select
                        value={field.value || 'none'}
                        onValueChange={(v) =>
                          field.onChange(v === 'none' ? '' : v)
                        }
                      >
                        <FormControl>
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='none'>{ts('none')}</SelectItem>
                          <SelectItem value='vip'>{ts('vip')}</SelectItem>
                          <SelectItem value='bonus'>{ts('bonus')}</SelectItem>
                          <SelectItem value='event'>{ts('event')}</SelectItem>
                          <SelectItem value='finale'>{ts('finale')}</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='scheduledAt'
                  render={({ field }) => (
                    <FormItem>
                      <div className='flex items-center gap-1.5'>
                        <FormLabel className='mb-0'>
                          {tf('schedulePublish')}
                        </FormLabel>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type='button'
                              className='inline-flex shrink-0 rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none'
                              aria-label={tf('schedulePublishAria')}
                            >
                              <CircleHelp className='h-3.5 w-3.5' />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent
                            side='top'
                            className='max-w-[240px] text-pretty'
                          >
                            {tf('schedulePublishHelp')}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <FormControl>
                        <DateTimePicker
                          selected={parseLocalDatetime(field.value ?? '')}
                          onSelect={(date) =>
                            field.onChange(toLocalDatetime(date))
                          }
                          disablePast
                          clearable
                          className='w-full'
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </BezelCard>

            <BezelCard innerClassName='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <StepBadge step={4} label={t('stepSave')} />
                <p className='text-sm text-muted-foreground'>{t('saveHint')}</p>
              </div>
              <div className='flex flex-wrap gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={saveMutation.isPending}
                  onClick={() =>
                    navigate({
                      to: '/series/$seriesId/chapters',
                      params: { seriesId },
                    })
                  }
                >
                  {tc('cancel')}
                </Button>
                <Button
                  type='button'
                  variant='secondary'
                  className='transition-[transform,opacity] duration-300 active:scale-[0.98]'
                  disabled={saveMutation.isPending}
                  onClick={form.handleSubmit((values) =>
                    onSubmit(values, false)
                  )}
                >
                  {t('saveDraft')}
                </Button>
                <Button
                  type='button'
                  className='transition-[transform,opacity] duration-300 active:scale-[0.98]'
                  disabled={saveMutation.isPending}
                  onClick={form.handleSubmit((values) =>
                    onSubmit(values, true)
                  )}
                >
                  {t('saveAndSubmit')}
                </Button>
              </div>
            </BezelCard>
          </form>
        </Form>
      </Main>
    </>
  )
}
