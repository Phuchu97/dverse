import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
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
import {
  DatePicker,
  parseDateParam,
  toDateParam,
} from '@/components/date-picker'

export type ContentProviderFilters = {
  search: string
  contactEmail: string
  status: string
  dateFrom: string
  dateTo: string
}

export const DEFAULT_CP_FILTERS: ContentProviderFilters = {
  search: '',
  contactEmail: '',
  status: '',
  dateFrom: '',
  dateTo: '',
}

export function hasActiveCpFilters(filters: ContentProviderFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.contactEmail.trim() !== '' ||
    Boolean(filters.status) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo)
  )
}

type Props = {
  filters: ContentProviderFilters
  onChange: (f: ContentProviderFilters) => void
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
    <div
      className={cn(
        'min-w-0',
        className,
        CMS_FORM_FIELD_CLASS,
        CMS_FILTER_CONTROL_CLASS
      )}
    >
      <Label className='text-sm font-medium'>{label}</Label>
      {children}
    </div>
  )
}

export function ContentProviderFiltersPanel({ filters, onChange }: Props) {
  const { t } = useTranslation('contentProviders', { keyPrefix: 'filters' })
  const { t: tw } = useTranslation('workflow', { keyPrefix: 'status' })
  const set = (patch: Partial<ContentProviderFilters>) =>
    onChange({ ...filters, ...patch })

  return (
    <BezelCard padding='sm' innerClassName='grid gap-4 p-4 sm:p-5'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6'>
        <FilterField label={t('search')} className='lg:col-span-2'>
          <Input
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder={t('searchPlaceholder')}
            className='h-10'
          />
        </FilterField>

        <FilterField label={t('contactEmail')} className='lg:col-span-2'>
          <Input
            type='email'
            value={filters.contactEmail}
            onChange={(e) => set({ contactEmail: e.target.value })}
            placeholder={t('contactEmailPlaceholder')}
            className='h-10'
          />
        </FilterField>

        <FilterField label={t('status')} className='lg:col-span-2'>
          <Select
            value={filters.status || 'all'}
            onValueChange={(v) => set({ status: v === 'all' ? '' : v })}
          >
            <SelectTrigger className='h-10 w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>{t('allStatuses')}</SelectItem>
              <SelectItem value='active'>{tw('active')}</SelectItem>
              <SelectItem value='inactive'>{tw('inactive')}</SelectItem>
              <SelectItem value='suspended'>{tw('suspended')}</SelectItem>
            </SelectContent>
          </Select>
        </FilterField>

        <FilterField label={t('dateFrom')} className='lg:col-span-3'>
          <DatePicker
            selected={parseDateParam(filters.dateFrom)}
            onSelect={(date) => set({ dateFrom: toDateParam(date) })}
            placeholder={t('datePlaceholder')}
            disableFuture={false}
            clearable
          />
        </FilterField>

        <FilterField label={t('dateTo')} className='lg:col-span-3'>
          <DatePicker
            selected={parseDateParam(filters.dateTo)}
            onSelect={(date) => set({ dateTo: toDateParam(date) })}
            placeholder={t('datePlaceholder')}
            disableFuture={false}
            clearable
          />
        </FilterField>
      </div>
    </BezelCard>
  )
}
