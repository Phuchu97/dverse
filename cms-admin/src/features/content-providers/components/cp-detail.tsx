import { useState } from 'react'
import { format } from 'date-fns'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { vi } from 'date-fns/locale'
import { ArrowLeft, Eye, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { contentProvidersApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'
import { usePermission } from '@/hooks/usePermission'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { BezelCard } from '@/components/cms/bezel-card'
import { StatusPill } from '@/components/cms/status-pill'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { CpContractPreviewDialog } from './cp-contract-preview-dialog'
import { CPFormDialog } from './cp-form-dialog'

type Props = { cpId: string }

function formatDate(value?: string) {
  if (!value) return '—'
  return format(new Date(value), 'd MMM yyyy', { locale: vi })
}

function contractFileName(url?: string) {
  if (!url) return undefined
  const segment = url.split('/').pop() ?? ''
  return segment.replace(/^uploads\/[a-f0-9-]+_/, '')
}

export function CPDetail({ cpId }: Props) {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const queryClient = useQueryClient()
  const canEdit = usePermission('cp_management.edit')
  const { t } = useTranslation('contentProviders', { keyPrefix: 'detail' })
  const [editOpen, setEditOpen] = useState(false)
  const [contractOpen, setContractOpen] = useState(false)

  const { data: cp, isLoading } = useQuery({
    queryKey: ['content-provider', cpId],
    queryFn: async () => (await contentProvidersApi.get(cpId)).data,
  })

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['cp-summary', cpId],
    queryFn: async () => (await contentProvidersApi.summary(cpId)).data,
  })

  const { data: storage, isLoading: storageLoading } = useQuery({
    queryKey: ['cp-storage', cpId],
    queryFn: async () => (await contentProvidersApi.storageStats(cpId)).data,
  })

  const now = Date.now()
  const contractExpireMs = cp?.contractExpireAt
    ? new Date(cp.contractExpireAt).getTime()
    : null
  const contractExpired = contractExpireMs !== null && contractExpireMs < now
  const contractExpiring =
    contractExpireMs !== null &&
    !contractExpired &&
    contractExpireMs < now + 30 * 86400000

  const kpiItems = [
    { key: 'series', value: summary?.seriesCount ?? 0 },
    { key: 'chapters', value: summary?.chapterCount ?? 0 },
    { key: 'published', value: summary?.publishedCount ?? 0 },
    { key: 'pending', value: summary?.pendingCount ?? 0 },
    {
      key: 'storage',
      value: storage ? `${Math.round(storage.storageKb / 1024)} MB` : '—',
    },
  ] as const

  const bank = cp?.bankAccountInfo

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main ref={containerRef} className='flex flex-1 flex-col gap-6 sm:gap-8'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <Button variant='ghost' size='sm' className='-ms-2 w-fit' asChild>
            <Link to='/content-providers'>
              <ArrowLeft className='me-1 h-4 w-4' /> {t('back')}
            </Link>
          </Button>
          {canEdit && !isLoading && (
            <Button
              variant='outline'
              size='sm'
              onClick={() => setEditOpen(true)}
            >
              <Pencil className='me-2 h-3.5 w-3.5' />
              {t('edit')}
            </Button>
          )}
        </div>

        {isLoading ? (
          <Skeleton className='h-56 w-full rounded-[1.75rem]' />
        ) : (
          <>
            <section className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start'>
              <BezelCard
                padding='sm'
                innerClassName='flex flex-col gap-5 p-5 sm:p-6'
              >
                <div className='flex flex-wrap items-start gap-4'>
                  <div className='h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-muted/40 ring-1 ring-foreground/8'>
                    {cp?.logoUrl ? (
                      <img
                        src={resolveMediaUrl(cp.logoUrl)}
                        alt={cp.name}
                        className='h-full w-full object-cover'
                      />
                    ) : (
                      <div className='flex h-full w-full items-center justify-center text-lg font-semibold text-muted-foreground'>
                        {cp?.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className='min-w-0 flex-1 space-y-2'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <h1 className='text-2xl font-semibold tracking-tight'>
                        {cp?.name}
                      </h1>
                      {cp?.status && <StatusPill status={cp.status} />}
                    </div>
                    <p className='text-sm text-muted-foreground'>
                      {t('memberSince', { date: formatDate(cp?.createdAt) })}
                    </p>
                    {(contractExpired || contractExpiring) && (
                      <p
                        className={cn(
                          'text-xs font-medium',
                          contractExpired
                            ? 'text-destructive'
                            : 'text-amber-600 dark:text-amber-400'
                        )}
                      >
                        {contractExpired
                          ? t('contractExpired')
                          : t('contractExpiring')}
                        {cp?.contractExpireAt &&
                          ` · ${t('contractUntil', { date: formatDate(cp.contractExpireAt) })}`}
                      </p>
                    )}
                  </div>
                </div>

                <div className='grid gap-4 border-t border-foreground/6 pt-5 sm:grid-cols-2'>
                  <div>
                    <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                      {t('email')}
                    </p>
                    <p className='mt-1 text-sm'>{cp?.contactEmail || '—'}</p>
                  </div>
                  <div>
                    <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                      {t('phone')}
                    </p>
                    <p className='mt-1 font-mono text-sm tabular-nums'>
                      {cp?.contactPhone || '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                      {t('revenueShare')}
                    </p>
                    <p className='mt-1 font-mono text-sm tabular-nums'>
                      {cp?.revenueSharePercent != null
                        ? `${cp.revenueSharePercent}%`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                      {t('contract')}
                    </p>
                    <div className='mt-1 flex flex-wrap items-center gap-2'>
                      {cp?.contractFileUrl ? (
                        <>
                          <p className='truncate text-sm'>
                            {contractFileName(cp.contractFileUrl)}
                          </p>
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='h-7 px-3 text-xs'
                            onClick={() => setContractOpen(true)}
                          >
                            <Eye className='me-1.5 h-3 w-3' />
                            {t('viewContract')}
                          </Button>
                        </>
                      ) : (
                        <p className='text-sm text-muted-foreground'>
                          {t('noContract')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </BezelCard>

              <BezelCard padding='sm' innerClassName='p-5'>
                <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                  {t('bank')}
                </p>
                {bank?.bankName || bank?.accountNumber ? (
                  <dl className='mt-4 space-y-3 text-sm'>
                    <div>
                      <dt className='text-muted-foreground'>{t('bankName')}</dt>
                      <dd className='mt-0.5 font-medium'>
                        {bank.bankName || '—'}
                      </dd>
                    </div>
                    {bank.branch && (
                      <div>
                        <dt className='text-muted-foreground'>
                          {t('bankBranch')}
                        </dt>
                        <dd className='mt-0.5'>{bank.branch}</dd>
                      </div>
                    )}
                    <div>
                      <dt className='text-muted-foreground'>
                        {t('accountNumber')}
                      </dt>
                      <dd className='mt-0.5 font-mono tabular-nums'>
                        {bank.accountNumber || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className='text-muted-foreground'>
                        {t('accountHolder')}
                      </dt>
                      <dd className='mt-0.5'>{bank.accountHolder || '—'}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className='mt-4 text-sm text-muted-foreground'>
                    {t('noBankInfo')}
                  </p>
                )}
              </BezelCard>
            </section>

            <section className='grid gap-4'>
              <h2 className='text-sm font-medium'>{t('overview')}</h2>
              <div
                className='grid gap-4 sm:grid-cols-2 xl:grid-cols-5'
                data-stagger-rows
              >
                {kpiItems.map((item) => (
                  <BezelCard
                    key={item.key}
                    padding='sm'
                    innerClassName='px-5 py-4'
                  >
                    <p className='text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase'>
                      {t(item.key)}
                    </p>
                    <p className='mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums'>
                      {summaryLoading ||
                      (item.key === 'storage' && storageLoading) ? (
                        <Skeleton className='h-9 w-16' />
                      ) : (
                        item.value
                      )}
                    </p>
                  </BezelCard>
                ))}
              </div>
            </section>
          </>
        )}
      </Main>

      <CPFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        cp={cp}
        onSaved={() => {
          queryClient.invalidateQueries({
            queryKey: ['content-provider', cpId],
          })
          queryClient.invalidateQueries({ queryKey: ['content-providers'] })
        }}
      />

      <CpContractPreviewDialog
        open={contractOpen}
        onOpenChange={setContractOpen}
        contractUrl={cp?.contractFileUrl}
        fileName={contractFileName(cp?.contractFileUrl)}
      />
    </>
  )
}
