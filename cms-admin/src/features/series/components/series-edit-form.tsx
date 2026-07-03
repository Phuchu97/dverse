import { useMutation, useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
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
import { getContentFormatLabel } from '@/lib/content-format'
import { getSeriesTypeLabel } from '@/lib/series-type'
import { buildSeriesFormState, normalizeSeriesStatus } from '../lib/normalize-series-form'
import { SeriesAuditPanel } from './series-audit-panel'
import { SeriesImageUploadField } from './series-image-upload-field'

const CONTENT_WARNINGS = ['violence', 'gore', 'sexual', 'language', 'drugs', 'horror']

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
      toast.success('Series saved')
      onSaved()
    },
    onError: () => toast.error('Save failed'),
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
        <FormSection title='Titles and credits'>
          <FormField label='Title (VN)'>
            <Input
              value={form.titleVn}
              onChange={(e) => setForm({ ...form, titleVn: e.target.value })}
            />
          </FormField>
          <FormField label='Title (EN)'>
            <Input
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            />
          </FormField>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label='Author'>
              <Input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </FormField>
            <FormField label='Artist'>
              <Input
                value={form.artist}
                onChange={(e) => setForm({ ...form, artist: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label='Publisher'>
            <Input
              value={form.publisher}
              onChange={(e) => setForm({ ...form, publisher: e.target.value })}
            />
          </FormField>
        </FormSection>

        <FormSection
          title='Synopsis'
          description='Catalog descriptions shown to readers in Vietnamese and English.'
        >
          <FormField label='Synopsis (VN)'>
            <Textarea
              className='min-h-28 leading-relaxed'
              value={form.synopsisVn}
              onChange={(e) => setForm({ ...form, synopsisVn: e.target.value })}
            />
          </FormField>
          <FormField label='Synopsis (EN)'>
            <Textarea
              className='min-h-24 leading-relaxed'
              value={form.synopsisEn}
              onChange={(e) => setForm({ ...form, synopsisEn: e.target.value })}
            />
          </FormField>
        </FormSection>

        <FormSection title='Publication'>
          <FormField label='Title type'>
            <p className='text-sm font-medium'>{getSeriesTypeLabel(series.type)}</p>
            <p className='text-xs text-muted-foreground'>
              Set when the series was created. Oneshot titles always have one chapter.
            </p>
          </FormField>
          <FormField label='Format'>
            <p className='text-sm font-medium'>
              {getContentFormatLabel(series.format)}
            </p>
            <p className='text-xs text-muted-foreground'>
              Set when the series was created. All chapters use this format.
            </p>
          </FormField>
          <FormField label='Status'>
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
                <SelectItem value='ongoing'>Ongoing</SelectItem>
                <SelectItem value='completed'>Completed</SelectItem>
                <SelectItem value='hiatus'>Hiatus</SelectItem>
                <SelectItem value='upcoming'>Upcoming</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField label='Age rating'>
            <Select
              value={form.ageRating || undefined}
              onValueChange={(v) => setForm({ ...form, ageRating: v })}
            >
              <SelectTrigger className='h-10 w-full'>
                <SelectValue placeholder='Select rating' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>All ages</SelectItem>
                <SelectItem value='13+'>13+</SelectItem>
                <SelectItem value='16+'>16+</SelectItem>
                <SelectItem value='18+'>18+</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <div className='flex items-center justify-between rounded-xl bg-muted/30 px-4 py-3'>
            <div>
              <p className='text-sm font-medium'>Reader comments</p>
              <p className='text-xs text-muted-foreground'>
                Allow comments on chapter pages for this series.
              </p>
            </div>
            <Switch
              checked={form.commentEnabled}
              onCheckedChange={(v) => setForm({ ...form, commentEnabled: v })}
            />
          </div>
        </FormSection>

        <FormSection
          title='Taxonomy'
          description='Genres, tropes, and moods used for discovery and filtering.'
        >
          <div className='grid gap-4 md:grid-cols-3'>
            {[
              { label: 'Genres', key: 'genreIds' as const, items: genres },
              { label: 'Tropes', key: 'tropeIds' as const, items: tropes },
              { label: 'Moods', key: 'moodIds' as const, items: moods },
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
                    <p className='text-xs text-muted-foreground'>None configured.</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </FormSection>

        <FormSection title='SEO'>
          <FormField
            label='URL slug'
            hint={`Preview: /series/${form.seoSlug || series.slug}`}
          >
            <Input
              value={form.seoSlug}
              onChange={(e) => setForm({ ...form, seoSlug: e.target.value })}
            />
          </FormField>
          <FormField label='Meta description'>
            <Textarea
              className='min-h-24 leading-relaxed'
              value={form.seoMetaDescription}
              onChange={(e) =>
                setForm({ ...form, seoMetaDescription: e.target.value })
              }
            />
          </FormField>
        </FormSection>

        <FormSection title='Ratings and content warnings'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField label='System rating'>
              <Input
                type='number'
                step='0.1'
                className='tabular-nums'
                value={form.systemRating}
                onChange={(e) => setForm({ ...form, systemRating: e.target.value })}
              />
            </FormField>
            <FormField label='Admin rating'>
              <Input
                type='number'
                step='0.1'
                className='tabular-nums'
                value={form.adminRating}
                onChange={(e) => setForm({ ...form, adminRating: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label='Content warnings'>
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
                  {w}
                </label>
              ))}
            </div>
          </FormField>
        </FormSection>

        <FormSection
          title='Related titles'
          description='Cross-link series readers might enjoy next.'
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
              <SelectValue placeholder='Add related title' />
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
                      Remove
                    </Button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className='text-sm text-muted-foreground'>No related titles yet.</p>
          )}
        </FormSection>

        <section>
          <div className='mb-4'>
            <h2 className='text-base font-semibold tracking-tight'>Change history</h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              Edits and lifecycle actions recorded for this series.
            </p>
          </div>
          <SeriesAuditPanel seriesId={series.id} />
        </section>
      </div>

      <aside className='grid gap-8 lg:col-span-4 lg:sticky lg:top-24 lg:self-start'>
        <FormSection title='Cover assets'>
          <SeriesImageUploadField
            label='Thumbnail'
            description='Portrait cover for catalog cards'
            value={form.thumbnailUrl}
            onChange={(url) => setForm({ ...form, thumbnailUrl: url })}
            aspect='portrait'
            embedded
          />
          <SeriesImageUploadField
            label='Banner'
            description='Wide hero image for the series page'
            value={form.bannerUrl}
            onChange={(url) => setForm({ ...form, bannerUrl: url })}
            aspect='banner'
            embedded
          />
        </FormSection>

        <FormSection
          title='License'
          description='Rights window and ownership for this title.'
        >
          <FormField label='License owner'>
            <Input
              value={form.licenseOwner}
              onChange={(e) => setForm({ ...form, licenseOwner: e.target.value })}
            />
          </FormField>
          <FormField label='Start date'>
            <Input
              type='date'
              value={form.licenseStartAt}
              onChange={(e) => setForm({ ...form, licenseStartAt: e.target.value })}
            />
          </FormField>
          <FormField label='End date'>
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
            {saveMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </BezelCard>
      </aside>
    </div>
  )
}
