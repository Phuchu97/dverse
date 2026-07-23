import { useEffect, useState } from 'react'
import { CaretSortIcon, CheckIcon } from '@radix-ui/react-icons'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { seriesApi } from '@/lib/api'
import { getContentFormatLabel } from '@/lib/content-format'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type SeriesPickerProps = {
  value: string
  onChange: (seriesId: string) => void
  enabled?: boolean
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
}

export function SeriesPicker({
  value,
  onChange,
  enabled = true,
  placeholder,
  searchPlaceholder,
  emptyMessage,
}: SeriesPickerProps) {
  const { t } = useTranslation('chapters', { keyPrefix: 'global.addChapter' })
  const { t: tc } = useTranslation('common')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300
    )
    return () => window.clearTimeout(timer)
  }, [search])

  const { data: results = [], isFetching } = useQuery({
    queryKey: ['series', 'picker', debouncedSearch],
    queryFn: async () =>
      (
        await seriesApi.list({
          search: debouncedSearch || undefined,
          isArchived: false,
          perPage: 10,
          page: 1,
        })
      ).data.items,
    enabled,
  })

  const selected = results.find((s) => s.id === value)

  const { data: selectedSeries } = useQuery({
    queryKey: ['series', value],
    queryFn: async () => (await seriesApi.get(value)).data,
    enabled: Boolean(value) && !selected,
  })

  const displaySeries = selected ?? selectedSeries

  return (
    <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          role='combobox'
          aria-expanded={pickerOpen}
          className={cn(
            'h-auto min-h-10 w-full justify-between rounded-md px-3 py-2 font-normal',
            !value && 'text-muted-foreground'
          )}
        >
          {displaySeries ? (
            <span className='flex min-w-0 items-center gap-3'>
              {displaySeries.thumbnailUrl ? (
                <img
                  src={resolveMediaUrl(displaySeries.thumbnailUrl)}
                  alt=''
                  className='aspect-[2/3] h-10 w-auto shrink-0 rounded object-cover ring-1 ring-foreground/10'
                />
              ) : (
                <span className='flex aspect-[2/3] h-10 w-auto shrink-0 items-center justify-center rounded bg-muted/50 ring-1 ring-foreground/10'>
                  <span className='text-[10px] text-muted-foreground'>—</span>
                </span>
              )}
              <span className='min-w-0 text-start'>
                <span className='block truncate font-medium text-foreground'>
                  {displaySeries.titleVn}
                </span>
                <span className='block truncate text-xs text-muted-foreground'>
                  {getContentFormatLabel(displaySeries.format)}
                </span>
              </span>
            </span>
          ) : (
            <span>{placeholder ?? t('seriesPlaceholder')}</span>
          )}
          <CaretSortIcon className='ms-2 h-4 w-4 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className='w-[var(--radix-popover-trigger-width)] p-0'
        align='start'
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder ?? t('seriesSearch')}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isFetching && results.length === 0 ? (
              <CommandEmpty>{tc('loading')}</CommandEmpty>
            ) : results.length === 0 ? (
              <CommandEmpty>{emptyMessage ?? t('seriesEmpty')}</CommandEmpty>
            ) : (
              <CommandGroup>
                {results.map((s) => (
                  <CommandItem
                    key={s.id}
                    value={s.id}
                    onSelect={() => {
                      onChange(s.id)
                      setPickerOpen(false)
                    }}
                  >
                    <CheckIcon
                      className={cn(
                        'me-2 h-4 w-4 shrink-0',
                        value === s.id ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {s.thumbnailUrl ? (
                      <img
                        src={resolveMediaUrl(s.thumbnailUrl)}
                        alt=''
                        className='me-2 aspect-[2/3] h-8 w-auto shrink-0 rounded object-cover'
                      />
                    ) : null}
                    <span className='min-w-0 flex-1 truncate'>
                      <span className='block truncate'>{s.titleVn}</span>
                      <span className='block truncate text-xs text-muted-foreground'>
                        {getContentFormatLabel(s.format)}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
