import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { CmsNoResultsState } from '@/components/cms/cms-no-results-state'
import { CmsTablePagination } from '@/components/cms/cms-table-pagination'

/** Uniform height for search inputs, selects, and comboboxes in CMS filter toolbars */
export const CMS_FILTER_CONTROL_CLASS =
  '[&_[data-slot=input]]:!h-10 [&_[data-slot=select-trigger]]:!h-10 [&_button[role=combobox]]:!h-10'

/** Gap between filter panel / toolbar and table: 24px (mobile/tablet) → 32px (desktop) */
export const CMS_FILTER_TO_TABLE_GAP_CLASS = 'space-y-6 lg:space-y-8'

export type CmsDataTableSearchProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export type CmsDataTablePaginationProps = {
  page: number
  pageSize: number
  total: number
  label?: string
  onPageChange: (page: number) => void
}

type CmsDataTableProps = {
  /** Panel above toolbar — e.g. advanced filters */
  filterPanel?: ReactNode
  search?: CmsDataTableSearchProps
  filters?: ReactNode
  actions?: ReactNode
  /** Custom toolbar replaces search/filters/actions row */
  toolbar?: ReactNode
  hint?: ReactNode
  isLoading?: boolean
  loadingClassName?: string
  /** True empty catalog / queue (no filters). Prefer over inline empty table rows. */
  empty?: ReactNode
  isEmpty?: boolean
  /**
   * When the list is empty because search/filters are active.
   * Renders the shared no-results state instead of `empty`.
   */
  hasActiveFilters?: boolean
  /** Clears search + filters; shown on the no-results state */
  onClearFilters?: () => void
  /** Optional search text shown as a chip in no-results */
  searchQuery?: string
  pagination?: CmsDataTablePaginationProps
  staggerRows?: boolean
  /** Children already include BezelCard (e.g. ChapterSortableTable) */
  bare?: boolean
  className?: string
  children: ReactNode
}

export function CmsDataTable({
  filterPanel,
  search,
  filters,
  actions,
  toolbar,
  hint,
  isLoading = false,
  loadingClassName,
  empty,
  isEmpty = false,
  hasActiveFilters = false,
  onClearFilters,
  searchQuery,
  pagination,
  staggerRows = false,
  bare = false,
  className,
  children,
}: CmsDataTableProps) {
  const { t: tc } = useTranslation('common')
  const showToolbar = Boolean(toolbar || search || filters || actions)
  const queryForChip = searchQuery ?? search?.value

  const tableBody = bare ? (
    children
  ) : (
    <div {...(staggerRows ? { 'data-stagger-rows': true } : {})}>
      <BezelCard padding='sm' innerClassName='overflow-hidden p-0'>
        {children}
      </BezelCard>
    </div>
  )

  const emptyContent =
    isEmpty && hasActiveFilters ? (
      <CmsNoResultsState query={queryForChip} onClearFilters={onClearFilters} />
    ) : isEmpty && empty ? (
      empty
    ) : isEmpty ? (
      <CmsListEmptyState />
    ) : null

  return (
    <div className={cn(CMS_FILTER_TO_TABLE_GAP_CLASS, className)}>
      {filterPanel}

      {showToolbar &&
        (toolbar ?? (
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div
              className={cn(
                'flex min-w-0 flex-1 flex-wrap items-center gap-2',
                CMS_FILTER_CONTROL_CLASS
              )}
            >
              {search ? (
                <Input
                  value={search.value}
                  onChange={(e) => search.onChange(e.target.value)}
                  placeholder={search.placeholder ?? tc('searchPlaceholder')}
                  className={cn('h-10 max-w-xs', search.className)}
                />
              ) : null}
              {filters}
            </div>
            {actions ? (
              <div className='flex shrink-0 flex-wrap items-center gap-2'>
                {actions}
              </div>
            ) : null}
          </div>
        ))}

      {hint ? (
        typeof hint === 'string' ? (
          <p className='text-xs text-muted-foreground'>{hint}</p>
        ) : (
          hint
        )
      ) : null}

      {isLoading ? (
        <Skeleton
          className={cn('h-[400px] w-full rounded-[1.75rem]', loadingClassName)}
        />
      ) : emptyContent ? (
        emptyContent
      ) : (
        <>
          {tableBody}
          {pagination ? (
            <CmsTablePagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              total={pagination.total}
              label={pagination.label}
              onPageChange={pagination.onPageChange}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

type CmsDataTableFilterPanelProps = {
  children: ReactNode
  className?: string
}

/** Labeled filter grid above the table toolbar */
export function CmsDataTableFilterPanel({
  children,
  className,
}: CmsDataTableFilterPanelProps) {
  return (
    <BezelCard
      padding='sm'
      innerClassName={cn(
        'grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem]',
        className
      )}
    >
      {children}
    </BezelCard>
  )
}

type CmsDataTableFilterFieldProps = {
  label: string
  children: ReactNode
  className?: string
}

export function CmsDataTableFilterField({
  label,
  children,
  className,
}: CmsDataTableFilterFieldProps) {
  return (
    <div className={cn('grid gap-2', CMS_FILTER_CONTROL_CLASS, className)}>
      <Label className='text-sm font-medium'>{label}</Label>
      {children}
    </div>
  )
}
