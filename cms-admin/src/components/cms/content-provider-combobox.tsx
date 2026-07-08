import { CaretSortIcon, CheckIcon } from '@radix-ui/react-icons'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { contentProvidersApi } from '@/lib/api'
import { cn } from '@/lib/utils'

type Props = {
  value: string
  onChange: (id: string) => void
  disabled?: boolean
  placeholder?: string
  allowAll?: boolean
  allLabel?: string
}

const MIN_SEARCH_LENGTH = 2

export function ContentProviderCombobox({
  value,
  onChange,
  disabled = false,
  placeholder,
  allowAll = false,
  allLabel,
}: Props) {
  const { t } = useTranslation('components', { keyPrefix: 'contentProviderCombobox' })
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const resolvedPlaceholder = placeholder ?? t('placeholder')
  const resolvedAllLabel = allLabel ?? t('allProviders')

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!open) {
      setSearch('')
      setDebouncedSearch('')
    }
  }, [open])

  const { data: selected } = useQuery({
    queryKey: ['content-providers', value],
    queryFn: async () => (await contentProvidersApi.get(value)).data,
    enabled: Boolean(value),
  })

  const canSearch = debouncedSearch.length >= MIN_SEARCH_LENGTH

  const { data: results = [], isFetching } = useQuery({
    queryKey: ['content-providers', 'search', debouncedSearch],
    queryFn: async () =>
      (await contentProvidersApi.list({
        search: debouncedSearch,
        status: 'active',
        perPage: 50,
      })).data.items,
    enabled: open && canSearch,
  })

  const label = !value && allowAll ? resolvedAllLabel : (selected?.name ?? resolvedPlaceholder)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          size='lg'
          role='combobox'
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'w-full justify-between rounded-md px-3 font-normal',
            !value && 'text-muted-foreground'
          )}
        >
          <span className='truncate'>{label}</span>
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
          <CommandList>
            {allowAll && !canSearch && (
              <CommandGroup>
                <CommandItem
                  value='all-providers'
                  onSelect={() => {
                    onChange('')
                    setOpen(false)
                  }}
                >
                  <CheckIcon
                    className={cn(
                      'me-2 h-4 w-4 shrink-0',
                      !value ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {resolvedAllLabel}
                </CommandItem>
              </CommandGroup>
            )}
            {!canSearch && !allowAll && (
              <CommandEmpty>
                {t('minSearchHint', { count: MIN_SEARCH_LENGTH })}
              </CommandEmpty>
            )}
            {!canSearch && allowAll && (
              <p className='px-3 py-2 text-xs text-muted-foreground'>
                {t('minSearchHint', { count: MIN_SEARCH_LENGTH })}
              </p>
            )}
            {canSearch && isFetching && (
              <CommandEmpty>{t('searching')}</CommandEmpty>
            )}
            {canSearch && !isFetching && results.length === 0 && (
              <CommandEmpty>{t('empty')}</CommandEmpty>
            )}
            {canSearch && results.length > 0 && (
              <CommandGroup>
                {results.map((cp) => (
                  <CommandItem
                    key={cp.id}
                    value={cp.id}
                    onSelect={() => {
                      onChange(cp.id)
                      setOpen(false)
                    }}
                  >
                    <CheckIcon
                      className={cn(
                        'me-2 h-4 w-4 shrink-0',
                        value === cp.id ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className='truncate'>{cp.name}</span>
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
