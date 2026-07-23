import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { seriesApi, type Series } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { getContentFormatDisplay } from '@/lib/content-format'
import {
  getSeriesTypeDescription,
  getSeriesTypeLabel,
  SERIES_TYPES,
} from '@/lib/series-type'
import { cn } from '@/lib/utils'
import {
  DatePicker,
  parseDateParam,
  toDateParam,
} from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { BezelCard } from '@/components/cms/bezel-card'
import { CMS_FORM_FIELD_CLASS } from '@/components/cms/cms-form-field'
import {
  buildSeriesFormState,
  normalizeSeriesStatus,
} from '../lib/normalize-series-form'
import { SeriesAuditPanel } from './series-audit-panel'
import { SeriesImageUploadField } from './series-image-upload-field'

type Props = {
  series: Series
  chapterCount?: number
  onSaved: () => void
}

function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={className}>
      <div className='mb-4'>
        <h2 className='text-base font-semibold tracking-tight'>{title}</h2>
        {description && (
          <p className='mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground'>
            {description}
          </p>
        )}
      </div>
      <BezelCard innerClassName='grid gap-4'>{children}</BezelCard>
    </section>
  )
}

function FormField({
  label,
  children,
  hint,
}: {
  label: string
  children: ReactNode
  hint?: string
}) {
  return (
    <div className={CMS_FORM_FIELD_CLASS}>
      <Label className='text-sm font-medium'>{label}</Label>
      {children}
      {hint && <p className='text-xs text-muted-foreground'>{hint}</p>}
    </div>
  )
}

function formSnapshot(form: ReturnType<typeof buildSeriesFormState>) {
  return JSON.stringify({
    ...form,
    genreIds: [...form.genreIds].sort(),
    tropeIds: [...form.tropeIds].sort(),
    moodIds: [...form.moodIds].sort(),
    contentWarning: [...form.contentWarning].sort(),
  })
}

export function SeriesEditForm({ series, chapterCount, onSaved }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'editForm' })
  const { t: ts } = useTranslation('series', { keyPrefix: 'status' })
  const { t: ta } = useTranslation('series', { keyPrefix: 'ageRating' })
  const { t: tc } = useTranslation('common')
  const [form, setForm] = useState(() => buildSeriesFormState(series))
  const [relatedIds, setRelatedIds] = useState<string[]>([])
  const initialSnapshot = useMemo(
    () => formSnapshot(buildSeriesFormState(series)),
    [series]
  )
  const isDirty = formSnapshot(form) !== initialSnapshot

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => (await taxonomyApi.listGenres()).data,
  })
  const { data: tropes = [] } = useQuery({
    queryKey: ['tropes'],
    queryFn: async () => (await taxonomyApi.listTropes()).data,
  })
  const { data: moods = [] } = useQuery({
    queryKey: ['moods'],
    queryFn: async () => (await taxonomyApi.listMoods()).data,
  })
  const { data: taxonomyOptions } = useQuery({
    queryKey: ['taxonomy-options'],
    queryFn: async () => (await taxonomyApi.listAll()).data,
  })
  const contentFormats = taxonomyOptions?.contentFormats ?? []
  const ageRatings = [...(taxonomyOptions?.ageRatings ?? [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  )
  const formatMeta = contentFormats.find(
    (item) => (item.code ?? item.id) === form.format
  )
  const formatDisplay = getContentFormatDisplay(form.format ?? '', formatMeta)
  const canEditTypeFormat = chapterCount === 0
  // Keep related IDs loaded so save does not clear them while the UI is hidden.
  const { data: related } = useQuery({
    queryKey: ['series-related', series.id],
    queryFn: async () => (await seriesApi.getRelated(series.id)).data,
    retry: false,
  })

  useEffect(() => {
    setForm(buildSeriesFormState(series))
  }, [series])

  useEffect(() => {
    setRelatedIds((related ?? []).map((s) => s.id).filter(Boolean))
  }, [related])

  const saveMutation = useMutation({
    mutationFn: async () => {
      await seriesApi.patch(series.id, {
        ...form,
        systemRating: form.systemRating ? Number(form.systemRating) : null,
        adminRating: form.adminRating ? Number(form.adminRating) : null,
        genreIds: form.genreIds,
        tropeIds: form.tropeIds,
        moodIds: form.moodIds,
        contentWarning: form.contentWarning,
        licenseStartAt: form.licenseStartAt || null,
        licenseEndAt: form.licenseEndAt || null,
      })
      await seriesApi.putRelated(
        series.id,
        relatedIds.filter((id) => id !== series.id)
      )
    },
    onSuccess: () => {
      toast.success(t('saved'))
      onSaved()
    },
    onError: () => toast.error(tc('saveFailed')),
  })

  const toggleTaxonomy = (
    key: 'genreIds' | 'tropeIds' | 'moodIds',
    id: string,
    checked: boolean
  ) => {
    setForm((f) => ({
      ...f,
      [key]: checked ? [...f[key], id] : f[key].filter((x) => x !== id),
    }))
  }

  return (
    <div className='grid gap-10 pb-24 lg:grid-cols-12 lg:gap-8'>
      <div className='flex justify-end lg:col-span-12'>
        <Button
          className='w-full transition-[transform,opacity] duration-300 active:scale-[0.98] sm:w-auto sm:min-w-40'
          onClick={() => saveMutation.mutate()}
          disabled={!isDirty || saveMutation.isPending}
        >
          {saveMutation.isPending ? tc('saving') : tc('saveChanges')}
        </Button>
      </div>

      <div className='grid gap-10 lg:col-span-8'>
        <FormSection title={t('sections.titlesCredits')}>
          <FormField label={t('fields.titleVn')}>
            <Input
              value={form.titleVn}
              onChange={(e) => setForm({ ...form, titleVn: e.target.value })}
            />
          </FormField>
          <FormField label={t('fields.titleEn')}>
            <Input
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            />
          </FormField>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label={t('fields.author')}>
              <Input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </FormField>
            <FormField label={t('fields.artist')}>
              <Input
                value={form.artist}
                onChange={(e) => setForm({ ...form, artist: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label={t('fields.publisher')}>
            <Input
              value={form.publisher}
              onChange={(e) => setForm({ ...form, publisher: e.target.value })}
            />
          </FormField>
        </FormSection>

        <FormSection
          title={t('sections.synopsis')}
          description={t('sections.synopsisDesc')}
        >
          <FormField label={t('fields.synopsisVn')}>
            <Textarea
              className='min-h-28 leading-relaxed'
              value={form.synopsisVn}
              onChange={(e) => setForm({ ...form, synopsisVn: e.target.value })}
            />
          </FormField>
          <FormField label={t('fields.synopsisEn')}>
            <Textarea
              className='min-h-24 leading-relaxed'
              value={form.synopsisEn}
              onChange={(e) => setForm({ ...form, synopsisEn: e.target.value })}
            />
          </FormField>
        </FormSection>

        <FormSection title={t('sections.publication')}>
          <FormField
            label={t('fields.titleType')}
            hint={
              canEditTypeFormat
                ? t('fields.titleTypeHintEditable')
                : t('fields.titleTypeHint')
            }
          >
            {canEditTypeFormat ? (
              <div className='grid gap-3 sm:grid-cols-2'>
                {SERIES_TYPES.map((item) => (
                  <button
                    key={item.value}
                    type='button'
                    onClick={() => setForm({ ...form, type: item.value })}
                    className={cn(
                      'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                      form.type === item.value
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
            ) : (
              <p className='text-sm font-medium'>
                {getSeriesTypeLabel(series.type)}
              </p>
            )}
          </FormField>
          <FormField
            label={t('fields.format')}
            hint={
              canEditTypeFormat
                ? t('fields.formatHintEditable')
                : t('fields.formatHint')
            }
          >
            {canEditTypeFormat ? (
              <div className='grid gap-3 sm:grid-cols-2'>
                {contentFormats.map((fmt) => {
                  const code = fmt.code ?? fmt.id
                  const { label, description } = getContentFormatDisplay(
                    code,
                    fmt
                  )
                  return (
                    <button
                      key={code}
                      type='button'
                      onClick={() => setForm({ ...form, format: code })}
                      className={cn(
                        'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                        form.format === code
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
                })}
                {!contentFormats.length && (
                  <p className='col-span-full text-sm text-muted-foreground'>
                    {t('fields.noContentFormats')}
                  </p>
                )}
              </div>
            ) : (
              <p className='text-sm font-medium'>{formatDisplay.label}</p>
            )}
          </FormField>
          <FormField label={t('fields.status')}>
            <Select
              value={form.status}
              onValueChange={(v) =>
                setForm({ ...form, status: normalizeSeriesStatus(v) })
              }
            >
              <SelectTrigger className='h-10 w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='ongoing'>{ts('ongoing')}</SelectItem>
                <SelectItem value='completed'>{ts('completed')}</SelectItem>
                <SelectItem value='hiatus'>{ts('hiatus')}</SelectItem>
                <SelectItem value='upcoming'>{ts('upcoming')}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t('fields.ageRating')}>
            <Select
              value={form.ageRating || undefined}
              onValueChange={(v) => setForm({ ...form, ageRating: v })}
            >
              <SelectTrigger className='h-10 w-full'>
                <SelectValue placeholder={ta('placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {ageRatings.map((rating) => {
                  const code = rating.code ?? rating.id
                  return (
                    <SelectItem key={code} value={code}>
                      {rating.name}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </FormField>
          <div className='flex items-center justify-between rounded-xl bg-muted/30 px-4 py-3'>
            <div>
              <p className='text-sm font-medium'>
                {t('fields.readerComments')}
              </p>
              <p className='text-xs text-muted-foreground'>
                {t('fields.readerCommentsDesc')}
              </p>
            </div>
            <Switch
              checked={form.commentEnabled}
              onCheckedChange={(v) => setForm({ ...form, commentEnabled: v })}
            />
          </div>
        </FormSection>

        <FormSection
          title={t('sections.taxonomy')}
          description={t('sections.taxonomyDesc')}
        >
          <div className='grid gap-4 md:grid-cols-3'>
            {[
              {
                label: t('fields.genres'),
                key: 'genreIds' as const,
                items: genres,
              },
              {
                label: t('fields.tropes'),
                key: 'tropeIds' as const,
                items: tropes,
              },
              {
                label: t('fields.moods'),
                key: 'moodIds' as const,
                items: moods,
              },
            ].map(({ label, key, items }) => (
              <div
                key={key}
                className='rounded-xl bg-muted/20 p-4 ring-1 ring-foreground/[0.04]'
              >
                <p className='mb-3 text-sm font-medium'>{label}</p>
                <div className='max-h-52 space-y-2 overflow-y-auto'>
                  {items.map((item) => (
                    <label
                      key={item.id}
                      className='flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-sm transition-colors hover:bg-muted/40'
                    >
                      <Checkbox
                        checked={form[key].includes(item.id)}
                        onCheckedChange={(c) =>
                          toggleTaxonomy(key, item.id, !!c)
                        }
                      />
                      <span className='truncate'>{item.name}</span>
                    </label>
                  ))}
                  {!items.length && (
                    <p className='text-xs text-muted-foreground'>
                      {t('fields.noneConfigured')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </FormSection>

        <FormSection title={t('sections.seo')}>
          <FormField
            label={t('fields.urlSlug')}
            hint={t('fields.slugPreview', {
              slug: form.seoSlug || series.slug,
            })}
          >
            <Input
              value={form.seoSlug}
              onChange={(e) => setForm({ ...form, seoSlug: e.target.value })}
            />
          </FormField>
          <FormField label={t('fields.metaDescription')}>
            <Textarea
              className='min-h-24 leading-relaxed'
              value={form.seoMetaDescription}
              onChange={(e) =>
                setForm({ ...form, seoMetaDescription: e.target.value })
              }
            />
          </FormField>
        </FormSection>

        <section>
          <div className='mb-4'>
            <h2 className='text-base font-semibold tracking-tight'>
              {t('sections.changeHistory')}
            </h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('sections.changeHistoryDesc')}
            </p>
          </div>
          <SeriesAuditPanel seriesId={series.id} />
        </section>
      </div>

      <aside className='grid gap-8 lg:sticky lg:top-24 lg:col-span-4 lg:self-start'>
        <FormSection title={t('sections.coverAssets')}>
          <SeriesImageUploadField
            label={t('fields.thumbnail')}
            description={t('fields.thumbnailDesc')}
            value={form.thumbnailUrl}
            onChange={(url) => setForm({ ...form, thumbnailUrl: url })}
            aspect='portrait'
            embedded
          />
          <SeriesImageUploadField
            label={t('fields.banner')}
            description={t('fields.bannerDesc')}
            value={form.bannerUrl}
            onChange={(url) => setForm({ ...form, bannerUrl: url })}
            aspect='banner'
            embedded
          />
        </FormSection>

        <FormSection
          title={t('sections.license')}
          description={t('sections.licenseDesc')}
        >
          <FormField label={t('fields.licenseOwner')}>
            <Input
              value={form.licenseOwner}
              onChange={(e) =>
                setForm({ ...form, licenseOwner: e.target.value })
              }
            />
          </FormField>
          <FormField label={t('fields.startDate')}>
            <DatePicker
              selected={parseDateParam(form.licenseStartAt)}
              onSelect={(date) =>
                setForm({ ...form, licenseStartAt: toDateParam(date) })
              }
              disableFuture={false}
              clearable
            />
          </FormField>
          <FormField label={t('fields.endDate')}>
            <DatePicker
              selected={parseDateParam(form.licenseEndAt)}
              onSelect={(date) =>
                setForm({ ...form, licenseEndAt: toDateParam(date) })
              }
              disableFuture={false}
              clearable
            />
          </FormField>
        </FormSection>
      </aside>
    </div>
  )
}
