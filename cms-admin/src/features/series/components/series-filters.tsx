import type { ReactNode } from 'react'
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
    <div className={className}>
      <Label className='mb-1.5 block text-xs font-medium text-muted-foreground'>
        {label}
      </Label>
      {children}
    </div>
  )
}

export function SeriesFiltersPanel({ filters, onChange, genres }: Props) {
  const set = (patch: Partial<SeriesFilters>) => onChange({ ...filters, ...patch })

  return (
    <BezelCard padding='sm' innerClassName='grid gap-5'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-12'>
        <FilterField label='Search' className='lg:col-span-5'>
          <Input
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder='Title, slug...'
            className='h-10'
          />
        </FilterField>
        <FilterField label='Provider' className='lg:col-span-7'>
          <ContentProviderCombobox
            value={filters.cpId}
            onChange={(cpId) => set({ cpId })}
            allowAll
            allLabel='All providers'
            placeholder='All providers'
          />
        </FilterField>
      </div>

      <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5'>
        <FilterField label='Status'>
          <Select
            value={filters.status || 'all'}
            onValueChange={(v) => set({ status: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All</SelectItem>
              <SelectItem value='ongoing'>Ongoing</SelectItem>
              <SelectItem value='completed'>Completed</SelectItem>
              <SelectItem value='hiatus'>Hiatus</SelectItem>
              <SelectItem value='upcoming'>Upcoming</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label='Format'>
          <Select
            value={filters.format || 'all'}
            onValueChange={(v) => set({ format: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>Any format</SelectItem>
              <SelectItem value='webtoon'>Webtoon</SelectItem>
              <SelectItem value='manga'>Manga</SelectItem>
              <SelectItem value='light_novel'>Light novel</SelectItem>
              <SelectItem value='ebook'>Ebook</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label='Genre'>
          <Select
            value={filters.genreId || 'all'}
            onValueChange={(v) => set({ genreId: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All genres</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label='Archive'>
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
              <SelectItem value='all'>All</SelectItem>
              <SelectItem value='no'>Active</SelectItem>
              <SelectItem value='yes'>Archived</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label='Sort' className='col-span-2 sm:col-span-1'>
          <Select
            value={filters.sort || 'created_desc'}
            onValueChange={(v) => set({ sort: v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='created_desc'>Newest</SelectItem>
              <SelectItem value='title_asc'>Title A-Z</SelectItem>
              <SelectItem value='title_desc'>Title Z-A</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>
      </div>
    </BezelCard>
  )
}
