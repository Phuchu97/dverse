import { useEffect, useMemo, useState } from 'react'
import { CaretSortIcon, CheckIcon } from '@radix-ui/react-icons'
import { useInfiniteQuery, useQueries } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { contentProvidersApi } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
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

type Props = {
  value: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
  placeholder?: string
}

const PAGE_SIZE = 10

export function ContentProviderMultiSelect({
  value,
  onChange,
  disabled = false,
  placeholder,
}: Props) {
  const { t } = useTranslation('components', {
    keyPrefix: 'contentProviderMultiSelect',
  })
  const { t: tc } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300
    )
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!open) {
      setSearch('')
      setDebouncedSearch('')
    }
  }, [open])

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
  } = useInfiniteQuery({
    queryKey: ['content-providers', 'multi-select', debouncedSearch],
    queryFn: async ({ pageParam }) => {
      const res = await contentProvidersApi.list({
        search: debouncedSearch || undefined,
        status: 'active',
        page: pageParam,
        perPage: PAGE_SIZE,
      })
      return res.data
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < lastPage.total ? allPages.length + 1 : undefined
    },
    enabled: open,
  })

  const listedItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  )

  const listedIds = useMemo(
    () => new Set(listedItems.map((cp) => cp.id)),
    [listedItems]
  )

  const missingSelectedIds = value.filter((id) => !listedIds.has(id))

  const selectedQueries = useQueries({
    queries: missingSelectedIds.map((id) => ({
      queryKey: ['content-provider', id],
      queryFn: async () => (await contentProvidersApi.get(id)).data,
      staleTime: 60_000,
    })),
  })

  const labelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const cp of listedItems) {
      map.set(cp.id, cp.name)
    }
    for (const query of selectedQueries) {
      if (query.data) {
        map.set(query.data.id, query.data.name)
      }
    }
    return map
  }, [listedItems, selectedQueries])

  const toggle = (id: string) => {
    onChange(
      value.includes(id) ? value.filter((item) => item !== id) : [...value, id]
    )
  }

  const resolvedPlaceholder = placeholder ?? t('placeholder')

  const triggerLabel =
    value.length === 0
      ? resolvedPlaceholder
      : value.length === 1
        ? (labelById.get(value[0]) ?? t('oneSelected'))
        : t('manySelected', { count: value.length })

  return (
    <div className='grid gap-2'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type='button'
            variant='outline'
            role='combobox'
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'h-auto min-h-10 w-full justify-between rounded-md px-3 py-2 font-normal',
              value.length === 0 && 'text-muted-foreground'
            )}
          >
            <span className='truncate text-start'>{triggerLabel}</span>
            <CaretSortIcon className='ms-2 h-4 w-4 shrink-0 opacity-50' />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className='w-[var(--radix-popover-trigger-width)] p-0'
          align='start'
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={t('searchPlaceholder')}
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className='max-h-56'>
              {isLoading || (isFetching && listedItems.length === 0) ? (
                <CommandEmpty>{t('loading')}</CommandEmpty>
              ) : listedItems.length === 0 ? (
                <CommandEmpty>{t('empty')}</CommandEmpty>
              ) : (
                <CommandGroup>
                  {listedItems.map((cp) => {
                    const selected = value.includes(cp.id)
                    return (
                      <CommandItem
                        key={cp.id}
                        value={cp.id}
                        onSelect={() => toggle(cp.id)}
                      >
                        <CheckIcon
                          className={cn(
                            'me-2 h-4 w-4 shrink-0',
                            selected ? 'opacity-100' : 'opacity-0'
                          )}
                        />
                        <span className='truncate'>{cp.name}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              )}
            </CommandList>
            {hasNextPage && (
              <div className='border-t border-border/60 p-2'>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-8 w-full rounded-md'
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                >
                  {isFetchingNextPage ? tc('loading') : t('loadMore')}
                </Button>
              </div>
            )}
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className='flex flex-wrap gap-1.5'>
          {value.map((id) => (
            <Badge
              key={id}
              variant='secondary'
              className='rounded-full font-normal'
            >
              {labelById.get(id) ?? tc('loading')}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
