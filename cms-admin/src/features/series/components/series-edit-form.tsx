import { useMutation, useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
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
import { seriesApi, type Series } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { getContentFormatDisplay } from '@/lib/content-format'
import { getSeriesTypeLabel } from '@/lib/series-type'
import { buildSeriesFormState, normalizeSeriesStatus } from '../lib/normalize-series-form'
import { SeriesAuditPanel } from './series-audit-panel'
import { SeriesImageUploadField } from './series-image-upload-field'

const CONTENT_WARNINGS = [
  'violence',
  'gore',
  'sexual',
  'language',
  'drugs',
  'horror',
] as const

type Props = {
  series: Series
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
    <div className='grid gap-1.5'>
      <Label className='text-sm font-medium'>{label}</Label>
      {children}
      {hint && <p className='text-xs text-muted-foreground'>{hint}</p>}
    </div>
  )
}

export function SeriesEditForm({ series, onSaved }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'editForm' })
  const { t: tSeries } = useTranslation('series')
  const { t: ts } = useTranslation('series', { keyPrefix: 'status' })
  const { t: ta } = useTranslation('series', { keyPrefix: 'ageRating' })
  const { t: tw } = useTranslation('series', { keyPrefix: 'contentWarnings' })
  const { t: tc } = useTranslation('common')
  const [form, setForm] = useState(() => buildSeriesFormState(series))
  const [relatedIds, setRelatedIds] = useState<string[]>([])
  const [relatedPickerKey, setRelatedPickerKey] = useState(0)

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
    (item) => (item.code ?? item.id) === series.format
  )
  const formatDisplay = getContentFormatDisplay(series.format ?? '', formatMeta)
  const { data: related } = useQuery({
    queryKey: ['series-related', series.id],
    queryFn: async () => (await seriesApi.getRelated(series.id)).data,
    retry: false,
  })
  const { data: allSeries } = useQuery({
    queryKey: ['series-picker'],
    queryFn: async () => (await seriesApi.list({ perPage: 100 })).data.items,
    retry: false,
  })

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
      await seriesApi.putRelated(series.id, relatedIds.filter((id) => id !== series.id))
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

  const toggleWarning = (value: string, checked: boolean) => {
    setForm((f) => ({
      ...f,
      contentWarning: checked
        ? [...f.contentWarning, value]
        : f.contentWarning.filter((x) => x !== value),
    }))
  }

  return (
    <div className='grid gap-10 pb-24 lg:grid-cols-12 lg:gap-8'>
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
          <FormField label={t('fields.titleType')}>
            <p className='text-sm font-medium'>{getSeriesTypeLabel(series.type)}</p>
            <p className='text-xs text-muted-foreground'>
              {t('fields.titleTypeHint')}
            </p>
          </FormField>
          <FormField label={t('fields.format')}>
            <p className='text-sm font-medium'>
              {formatDisplay.label}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('fields.formatHint')}
            </p>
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
              <p className='text-sm font-medium'>{t('fields.readerComments')}</p>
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
              { label: t('fields.genres'), key: 'genreIds' as const, items: genres },
              { label: t('fields.tropes'), key: 'tropeIds' as const, items: tropes },
              { label: t('fields.moods'), key: 'moodIds' as const, items: moods },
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
                        onCheckedChange={(c) => toggleTaxonomy(key, item.id, !!c)}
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

        <FormSection title={t('sections.ratingsWarnings')}>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label={t('fields.systemRating')}>
              <Input
                type='number'
                step='0.1'
                className='tabular-nums'
                value={form.systemRating}
                onChange={(e) => setForm({ ...form, systemRating: e.target.value })}
              />
            </FormField>
            <FormField label={t('fields.adminRating')}>
              <Input
                type='number'
                step='0.1'
                className='tabular-nums'
                value={form.adminRating}
                onChange={(e) => setForm({ ...form, adminRating: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label={t('fields.contentWarnings')}>
            <div className='flex flex-wrap gap-3'>
              {CONTENT_WARNINGS.map((w) => (
                <label
                  key={w}
                  className='flex cursor-pointer items-center gap-2 rounded-full bg-muted/30 px-3 py-1.5 text-sm capitalize transition-colors hover:bg-muted/50'
                >
                  <Checkbox
                    checked={form.contentWarning.includes(w)}
                    onCheckedChange={(c) => toggleWarning(w, !!c)}
                  />
                  {tw(w)}
                </label>
              ))}
            </div>
          </FormField>
        </FormSection>

        <FormSection
          title={t('sections.relatedTitles')}
          description={t('sections.relatedDesc')}
        >
          <Select
            key={relatedPickerKey}
            onValueChange={(id) => {
              if (id && !relatedIds.includes(id)) {
                setRelatedIds([...relatedIds, id])
                setRelatedPickerKey((k) => k + 1)
              }
            }}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue placeholder={t('fields.addRelated')} />
            </SelectTrigger>
            <SelectContent>
              {(allSeries ?? [])
                .filter((s) => s.id !== series.id && !relatedIds.includes(s.id))
                .map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.titleVn}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {relatedIds.length > 0 ? (
            <ul className='space-y-2'>
              {relatedIds.map((id) => {
                const title = allSeries?.find((s) => s.id === id)?.titleVn ?? id
                return (
                  <li
                    key={id}
                    className='flex items-center justify-between rounded-xl bg-muted/30 px-3 py-2 text-sm'
                  >
                    <span className='truncate pe-3'>{title}</span>
                    <Button
                      variant='ghost'
                      size='sm'
                      className='shrink-0 rounded-full'
                      onClick={() =>
                        setRelatedIds(relatedIds.filter((x) => x !== id))
                      }
                    >
                      {tSeries('remove')}
                    </Button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className='text-sm text-muted-foreground'>{t('fields.noRelated')}</p>
          )}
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

      <aside className='grid gap-8 lg:col-span-4 lg:sticky lg:top-24 lg:self-start'>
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
              onChange={(e) => setForm({ ...form, licenseOwner: e.target.value })}
            />
          </FormField>
          <FormField label={t('fields.startDate')}>
            <Input
              type='date'
              value={form.licenseStartAt}
              onChange={(e) => setForm({ ...form, licenseStartAt: e.target.value })}
            />
          </FormField>
          <FormField label={t('fields.endDate')}>
            <Input
              type='date'
              value={form.licenseEndAt}
              onChange={(e) => setForm({ ...form, licenseEndAt: e.target.value })}
            />
          </FormField>
        </FormSection>

        <BezelCard innerClassName='p-4'>
          <Button
            className='w-full rounded-full transition-[transform,opacity] duration-300 active:scale-[0.98]'
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? tc('saving') : tc('saveChanges')}
          </Button>
        </BezelCard>
      </aside>
    </div>
  )
}
