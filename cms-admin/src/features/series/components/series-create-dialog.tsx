import { useEffect, useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { seriesApi } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { getContentFormatDisplay } from '@/lib/content-format'
import {
  getSeriesTypeDescription,
  getSeriesTypeLabel,
  SERIES_TYPES,
} from '@/lib/series-type'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormDescription,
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { BezelCard } from '@/components/cms/bezel-card'
import { ContentProviderCombobox } from '@/components/cms/content-provider-combobox'
import { SeriesImageUploadField } from './series-image-upload-field'

type CreateSeriesForm = {
  contentProviderId: string
  titleVn: string
  titleEn?: string
  author: string
  artist?: string
  publisher?: string
  synopsisVn: string
  format: string
  type: 'series' | 'oneshot'
  status: 'ongoing' | 'completed' | 'hiatus' | 'upcoming'
  ageRating: string
  thumbnailUrl: string
  bannerUrl: string
  genreIds: string[]
  seoSlug?: string
}

function RequiredMark() {
  return (
    <span className='ms-0.5 text-destructive' aria-hidden='true'>
      *
    </span>
  )
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: () => void
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function SeriesCreateDialog({ open, onOpenChange, onCreated }: Props) {
  const navigate = useNavigate()
  const { t } = useTranslation('series', { keyPrefix: 'create' })
  const { t: ts } = useTranslation('series', { keyPrefix: 'status' })
  const { t: ta } = useTranslation('series', { keyPrefix: 'ageRating' })
  const { t: tc } = useTranslation('common')

  const { data: taxonomyOptions, isLoading: taxonomyLoading } = useQuery({
    queryKey: ['taxonomy-options'],
    queryFn: async () => (await taxonomyApi.listAll()).data,
    enabled: open,
  })

  const contentFormats = useMemo(() => {
    const items = taxonomyOptions?.contentFormats ?? []
    return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [taxonomyOptions])

  const ageRatings = useMemo(() => {
    const items = taxonomyOptions?.ageRatings ?? []
    return [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [taxonomyOptions])

  const createSeriesSchema = useMemo(
    () =>
      z.object({
        contentProviderId: z.string().min(1, t('validation.cpRequired')),
        titleVn: z.string().min(1, t('validation.titleVnRequired')),
        titleEn: z.string().optional(),
        author: z.string().min(1, t('validation.authorRequired')),
        artist: z.string().optional(),
        publisher: z.string().optional(),
        synopsisVn: z.string().min(20, t('validation.synopsisMin')),
        format: z.string().min(1, t('validation.formatRequired')),
        type: z.enum(['series', 'oneshot']),
        status: z.enum(['ongoing', 'completed', 'hiatus', 'upcoming']),
        ageRating: z.string().min(1, t('validation.ageRatingRequired')),
        thumbnailUrl: z.string().min(1, t('validation.thumbnailRequired')),
        bannerUrl: z.string().min(1, t('validation.bannerRequired')),
        genreIds: z.array(z.string()).min(1, t('validation.genreRequired')),
        seoSlug: z.string().optional(),
      }),
    [t]
  )

  const form = useForm<CreateSeriesForm>({
    resolver: zodResolver(createSeriesSchema),
    defaultValues: {
      contentProviderId: '',
      titleVn: '',
      titleEn: '',
      author: '',
      artist: '',
      publisher: '',
      synopsisVn: '',
      format: 'manga',
      type: 'series',
      status: 'ongoing',
      ageRating: '',
      thumbnailUrl: '',
      bannerUrl: '',
      genreIds: [],
      seoSlug: '',
    },
  })

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => (await taxonomyApi.listGenres()).data,
    enabled: open,
  })

  useEffect(() => {
    if (!open || !contentFormats.length) return
    const codes = contentFormats.map((item) => item.code ?? item.id)
    const current = form.getValues('format')
    if (!codes.includes(current)) {
      form.setValue('format', codes.includes('manga') ? 'manga' : codes[0])
    }
  }, [open, contentFormats, form])

  useEffect(() => {
    if (!open) {
      form.reset()
    }
  }, [open, form])

  const createMutation = useMutation({
    mutationFn: (values: CreateSeriesForm) => {
      const slug =
        values.seoSlug?.trim() ||
        `${slugify(values.titleVn)}-${Date.now().toString(36)}`
      return seriesApi.create({
        contentProviderId: values.contentProviderId,
        titleVn: values.titleVn.trim(),
        titleEn: values.titleEn?.trim() || undefined,
        author: values.author.trim(),
        artist: values.artist?.trim() || undefined,
        publisher: values.publisher?.trim() || undefined,
        synopsisVn: values.synopsisVn.trim(),
        format: values.format,
        type: values.type,
        status: values.status,
        ageRating: values.ageRating,
        thumbnailUrl: values.thumbnailUrl,
        bannerUrl: values.bannerUrl,
        genreIds: values.genreIds,
        slug,
        seoSlug: values.seoSlug?.trim() || slug,
      })
    },
    onSuccess: (res) => {
      const seriesId = res.data.id
      toast.success(t('created'))
      onCreated()
      onOpenChange(false)
      form.reset()
      navigate({
        to: '/series/$seriesId/chapters/new',
        params: { seriesId },
      })
    },
    onError: () => toast.error(t('createFailed')),
  })

  const titleVn = form.watch('titleVn')
  const seoSlug = form.watch('seoSlug')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl md:max-w-2xl'>
        <SheetHeader className='shrink-0 border-b px-6 py-5 text-start'>
          <span className='mb-2 inline-flex w-fit rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase'>
            {t('eyebrow')}
          </span>
          <SheetTitle className='text-2xl font-semibold tracking-tight'>
            {t('title')}
          </SheetTitle>
          <SheetDescription className='max-w-md leading-relaxed'>
            {t('description')}
          </SheetDescription>
        </SheetHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-6'>
          <Form {...form}>
            <form
              id='series-create-form'
              className='grid gap-8 py-6 pb-8'
              onSubmit={form.handleSubmit((values) =>
                createMutation.mutate(values)
              )}
            >
              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('ownership')}</h3>
                <FormField
                  control={form.control}
                  name='contentProviderId'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('contentProvider')}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <ContentProviderCombobox
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('titlesCredits')}</h3>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='titleVn'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('fields.titleVn')}
                          <RequiredMark />
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('titleVnPlaceholder')}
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
                      <FormItem>
                        <FormLabel>{t('fields.titleEn')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('titleEnPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='author'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('fields.author')}
                          <RequiredMark />
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('authorPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='artist'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fields.artist')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('artistPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name='publisher'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.publisher')}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('publisherPlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('coverAssets')}</h3>
                <div className='grid gap-6'>
                  <FormField
                    control={form.control}
                    name='thumbnailUrl'
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <SeriesImageUploadField
                            label={t('fields.thumbnail')}
                            description={t('thumbnailDesc')}
                            value={field.value}
                            onChange={field.onChange}
                            aspect='portrait'
                            required
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='bannerUrl'
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <SeriesImageUploadField
                            label={t('fields.banner')}
                            description={t('bannerDesc')}
                            value={field.value}
                            onChange={field.onChange}
                            aspect='banner'
                            required
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>
                  {t('synopsisClassification')}
                </h3>
                <FormField
                  control={form.control}
                  name='type'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('fields.titleType')}
                        <RequiredMark />
                      </FormLabel>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        {SERIES_TYPES.map((item) => (
                          <button
                            key={item.value}
                            type='button'
                            onClick={() => field.onChange(item.value)}
                            className={cn(
                              'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                              field.value === item.value
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-muted/40'
                            )}
                          >
                            <p className='text-sm font-medium'>
                              {getSeriesTypeLabel(item.value)}
                            </p>
                            <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                              {getSeriesTypeDescription(item.value)}
                            </p>
                          </button>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='format'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('fields.contentFormat')}
                        <RequiredMark />
                      </FormLabel>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        {taxonomyLoading ? (
                          <>
                            <Skeleton className='h-[72px] rounded-xl' />
                            <Skeleton className='h-[72px] rounded-xl' />
                          </>
                        ) : (
                          contentFormats.map((fmt) => {
                            const code = fmt.code ?? fmt.id
                            const { label, description } =
                              getContentFormatDisplay(code, fmt)
                            return (
                              <button
                                key={code}
                                type='button'
                                onClick={() => field.onChange(code)}
                                className={cn(
                                  'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                                  field.value === code
                                    ? 'border-primary bg-primary/5'
                                    : 'border-border hover:bg-muted/40'
                                )}
                              >
                                <p className='text-sm font-medium'>{label}</p>
                                {description ? (
                                  <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                                    {description}
                                  </p>
                                ) : null}
                              </button>
                            )
                          })
                        )}
                        {!taxonomyLoading && !contentFormats.length && (
                          <p className='col-span-full text-sm text-muted-foreground'>
                            {t('noContentFormats')}
                          </p>
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='synopsisVn'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {t('fields.synopsisVn')}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          className='min-h-28 leading-relaxed'
                          placeholder={t('synopsisPlaceholder')}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className='grid gap-4'>
                  <FormField
                    control={form.control}
                    name='status'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('fields.status')}
                          <RequiredMark />
                        </FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='ongoing'>
                              {ts('ongoing')}
                            </SelectItem>
                            <SelectItem value='completed'>
                              {ts('completed')}
                            </SelectItem>
                            <SelectItem value='hiatus'>
                              {ts('hiatus')}
                            </SelectItem>
                            <SelectItem value='upcoming'>
                              {ts('upcoming')}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='ageRating'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('fields.ageRating')}
                          <RequiredMark />
                        </FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={ta('placeholder')} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {ageRatings.map((rating) => {
                              const code = rating.code ?? rating.id
                              return (
                                <SelectItem key={code} value={code}>
                                  {rating.name}
                                </SelectItem>
                              )
                            })}
                            {!ageRatings.length && (
                              <SelectItem value='__none__' disabled>
                                {t('noAgeRatings')}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <section className='grid gap-3'>
                <div>
                  <h3 className='text-sm font-medium'>
                    {t('genres')}
                    <RequiredMark />
                  </h3>
                  <p className='text-xs text-muted-foreground'>
                    {t('genresHint')}
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name='genreIds'
                  render={({ field }) => (
                    <FormItem>
                      <BezelCard padding='sm'>
                        <div className='grid max-h-40 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3'>
                          {genres.map((genre) => {
                            const checked = field.value.includes(genre.id)
                            return (
                              <label
                                key={genre.id}
                                className='flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/40'
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(c) => {
                                    if (c) {
                                      field.onChange([...field.value, genre.id])
                                    } else {
                                      field.onChange(
                                        field.value.filter(
                                          (id) => id !== genre.id
                                        )
                                      )
                                    }
                                  }}
                                />
                                <span className='truncate'>{genre.name}</span>
                              </label>
                            )
                          })}
                          {!genres.length && (
                            <p className='col-span-full text-sm text-muted-foreground'>
                              {t('noGenres')}
                            </p>
                          )}
                        </div>
                      </BezelCard>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('seo')}</h3>
                <FormField
                  control={form.control}
                  name='seoSlug'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.urlSlug')}</FormLabel>
                      <FormControl>
                        <Input placeholder={t('slugPlaceholder')} {...field} />
                      </FormControl>
                      <FormDescription>
                        {t('slugPreview', {
                          slug: seoSlug || slugify(titleVn) || t('yourSlug'),
                        })}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>
            </form>
          </Form>
        </div>

        <SheetFooter className='shrink-0 flex-row justify-end gap-2 border-t px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button
            type='submit'
            form='series-create-form'
            className='group px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? t('creating') : t('submit')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
