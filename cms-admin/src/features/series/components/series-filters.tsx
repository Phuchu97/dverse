import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BezelCard } from '@/components/cms/bezel-card'
import { ContentProviderCombobox } from '@/components/cms/content-provider-combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { TaxonomyItem } from '@/lib/api/taxonomy'
import { CMS_FILTER_CONTROL_CLASS } from '@/components/cms/cms-data-table'
import { CONTENT_FORMATS, getContentFormatLabel } from '@/lib/content-format'
import { cn } from '@/lib/utils'

export type SeriesFilters = {
  search: string
  status: string
  sort: string
  cpId: string
  format: string
  genreId: string
  isArchived?: boolean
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
    <div className={cn(className, CMS_FILTER_CONTROL_CLASS)}>
      <Label className='mb-1.5 block text-xs font-medium text-muted-foreground'>
        {label}
      </Label>
      {children}
    </div>
  )
}

export function SeriesFiltersPanel({ filters, onChange, genres }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'filters' })
  const { t: ts } = useTranslation('series', { keyPrefix: 'status' })
  const set = (patch: Partial<SeriesFilters>) => onChange({ ...filters, ...patch })

  return (
    <BezelCard padding='sm' innerClassName='grid gap-5'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-12'>
        <FilterField label={t('search')} className='lg:col-span-5'>
          <Input
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder={t('searchPlaceholder')}
            className='h-10'
          />
        </FilterField>
        <FilterField label={t('provider')} className='lg:col-span-7'>
          <ContentProviderCombobox
            value={filters.cpId}
            onChange={(cpId) => set({ cpId })}
            allowAll
            allLabel={t('allProviders')}
            placeholder={t('allProviders')}
          />
        </FilterField>
      </div>

      <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'>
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

        <FilterField label={t('sort')} className='col-span-2 sm:col-span-1'>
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
