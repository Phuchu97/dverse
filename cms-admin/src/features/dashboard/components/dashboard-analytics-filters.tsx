import { useTranslation } from 'react-i18next'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type DashboardFilters = {
  days: number
  format: string
  genreId: string
}

type Props = {
  filters: DashboardFilters
  genres: { id: string; name: string }[]
  onChange: (patch: Partial<DashboardFilters>) => void
}

export function DashboardAnalyticsFilters({
  filters,
  genres,
  onChange,
}: Props) {
  const { t } = useTranslation('dashboard')

  return (
    <>
      <Select
        value={filters.format || 'all'}
        onValueChange={(v) =>
          onChange({ format: v === 'all' ? '' : v })
        }
      >
        <SelectTrigger size='sm' className='h-8 rounded-full text-xs'>
          <span className='text-muted-foreground'>{t('filters.format')}: </span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='all'>{t('filters.allFormats')}</SelectItem>
          <SelectItem value='manga'>{t('filters.manga')}</SelectItem>
          <SelectItem value='light_novel'>{t('filters.lightNovel')}</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.genreId || 'all'}
        onValueChange={(v) =>
          onChange({ genreId: v === 'all' ? '' : v })
        }
      >
        <SelectTrigger size='sm' className='h-8 min-w-[9rem] rounded-full text-xs'>
          <span className='text-muted-foreground'>{t('filters.genre')}: </span>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='all'>{t('filters.allGenres')}</SelectItem>
          {genres.map((g) => (
            <SelectItem key={g.id} value={g.id}>
              {g.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}
