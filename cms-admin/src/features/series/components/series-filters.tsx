import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaxonomyItem } from '@/lib/api/taxonomy'
import { CONTENT_FORMATS, getContentFormatLabel } from '@/lib/content-format'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { BezelCard } from '@/components/cms/bezel-card'
import { CMS_FILTER_CONTROL_CLASS } from '@/components/cms/cms-data-table'
import { CMS_FORM_FIELD_CLASS } from '@/components/cms/cms-form-field'
import { ContentProviderCombobox } from '@/components/cms/content-provider-combobox'

export type SeriesFilters = {
  search: string
  status: string
  sort: string
  cpId: string
  format: string
  genreId: string
  isArchived?: boolean
}

export const DEFAULT_SERIES_FILTERS: SeriesFilters = {
  search: '',
  status: '',
  cpId: '',
  format: '',
  genreId: '',
  sort: 'created_desc',
  isArchived: undefined,
}

export function hasActiveSeriesFilters(filters: SeriesFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    Boolean(filters.status) ||
    Boolean(filters.cpId) ||
    Boolean(filters.format) ||
    Boolean(filters.genreId) ||
    filters.isArchived !== undefined ||
    filters.sort !== DEFAULT_SERIES_FILTERS.sort
  )
}

type Props = {
  filters: SeriesFilters
  onChange: (f: SeriesFilters) => void
  genres: TaxonomyItem[]
}

function FilterField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn(className, CMS_FORM_FIELD_CLASS, CMS_FILTER_CONTROL_CLASS)}>
      <Label className='text-sm font-medium'>{label}</Label>
      {children}
    </div>
  )
}

export function SeriesFiltersPanel({ filters, onChange, genres }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'filters' })
  const { t: ts } = useTranslation('series', { keyPrefix: 'status' })
  const set = (patch: Partial<SeriesFilters>) =>
    onChange({ ...filters, ...patch })

  return (
    <BezelCard padding='sm' innerClassName='grid gap-5'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <FilterField label={t('search')}>
          <Input
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder={t('searchPlaceholder')}
            className='h-10'
          />
        </FilterField>
        <FilterField label={t('provider')}>
          <ContentProviderCombobox
            value={filters.cpId}
            onChange={(cpId) => set({ cpId })}
            allowAll
            allLabel={t('allProviders')}
            placeholder={t('allProviders')}
          />
        </FilterField>
        <FilterField label={t('status')}>
          <Select
            value={filters.status || 'all'}
            onValueChange={(v) => set({ status: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('all')}</SelectItem>
              <SelectItem value='ongoing'>{ts('ongoing')}</SelectItem>
              <SelectItem value='completed'>{ts('completed')}</SelectItem>
              <SelectItem value='hiatus'>{ts('hiatus')}</SelectItem>
              <SelectItem value='upcoming'>{ts('upcoming')}</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>
      </div>

      <div className='grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <FilterField label={t('format')}>
          <Select
            value={filters.format || 'all'}
            onValueChange={(v) => set({ format: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('anyFormat')}</SelectItem>
              {CONTENT_FORMATS.map((fmt) => (
                <SelectItem key={fmt.value} value={fmt.value}>
                  {getContentFormatLabel(fmt.value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label={t('genre')}>
          <Select
            value={filters.genreId || 'all'}
            onValueChange={(v) => set({ genreId: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('allGenres')}</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label={t('archive')}>
          <Select
            value={
              filters.isArchived === undefined
                ? 'all'
                : filters.isArchived
                  ? 'yes'
                  : 'no'
            }
            onValueChange={(v) =>
              set({
                isArchived: v === 'all' ? undefined : v === 'yes',
              })
            }
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('all')}</SelectItem>
              <SelectItem value='no'>{t('active')}</SelectItem>
              <SelectItem value='yes'>{t('archived')}</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label={t('sort')}>
          <Select
            value={filters.sort || 'created_desc'}
            onValueChange={(v) => set({ sort: v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='created_desc'>{t('newest')}</SelectItem>
              <SelectItem value='title_asc'>{t('titleAsc')}</SelectItem>
              <SelectItem value='title_desc'>{t('titleDesc')}</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>
      </div>
    </BezelCard>
  )
}
