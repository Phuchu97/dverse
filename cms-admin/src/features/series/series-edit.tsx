import { ArrowLeftIcon, ArrowRightIcon } from '@radix-ui/react-icons'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { List } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { seriesApi } from '@/lib/api'
import { isOneshotSeries } from '@/lib/series-type'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { SeriesEditForm } from '@/features/series/components/series-edit-form'

type Props = { seriesId: string }

export function SeriesEdit({ seriesId }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'edit' })
  const { t: tSeries } = useTranslation('series')

  const {
    data: series,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['series', seriesId],
    queryFn: async () => (await seriesApi.get(seriesId)).data,
  })

  const { data: summary, refetch: refetchSummary } = useQuery({
    queryKey: ['series-summary', seriesId],
    queryFn: async () => (await seriesApi.summary(seriesId)).data,
    retry: false,
  })

  const chaptersLabel = series && isOneshotSeries(series.type)
    ? tSeries('content')
    : t('viewChapters')

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
        <Button variant='ghost' size='sm' className='w-fit' asChild>
          <Link to='/series'>
            <ArrowLeftIcon className='me-1 h-4 w-4' /> {t('backToSeries')}
          </Link>
        </Button>
        <CmsPageHeader
          title={series?.titleVn ?? t('loading')}
          description={
            summary
              ? t('summaryStats', {
                  chapters: summary.chapterCount,
                  published: summary.publishedCount,
                  media: (summary.storageKb / 1024).toFixed(1),
                })
              : t('summaryDescription')
          }
          actions={
            series ? (
              <Button variant='outline' asChild>
                <Link
                  to='/series/$seriesId/chapters'
                  params={{ seriesId }}
                >
                  <List className='me-2 h-4 w-4' />
                  {chaptersLabel}
                  <ArrowRightIcon className='ms-2 h-3.5 w-3.5 opacity-70' />
                </Link>
              </Button>
            ) : undefined
          }
        />
        {isLoading ? (
          <Skeleton className='h-[640px] w-full rounded-[1.75rem]' />
        ) : isError || !series ? (
          <div className='rounded-[1.75rem] border border-destructive/30 bg-destructive/5 p-8 text-center'>
            <p className='text-lg font-medium'>{t('loadErrorTitle')}</p>
            <p className='mt-2 text-sm text-muted-foreground'>
              {t('loadErrorDesc')}
            </p>
            <div className='mt-6 flex justify-center gap-3'>
              <Button variant='outline' asChild>
                <Link to='/series'>{t('backToSeries')}</Link>
              </Button>
              <Button onClick={() => refetch()}>{t('tryAgain')}</Button>
            </div>
          </div>
        ) : (
          <SeriesEditForm
            key={series.id}
            series={series}
            chapterCount={summary?.chapterCount}
            onSaved={() => {
              void refetch()
              void refetchSummary()
            }}
          />
        )}
      </Main>
    </>
  )
}
