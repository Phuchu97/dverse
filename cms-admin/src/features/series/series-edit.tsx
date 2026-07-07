import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { ConfigDrawer } from '@/components/config-drawer'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { seriesApi } from '@/lib/api'
import { SeriesEditForm } from '@/features/series/components/series-edit-form'

type Props = { seriesId: string }

export function SeriesEdit({ seriesId }: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'edit' })

  const { data: series, isLoading, isError, refetch } = useQuery({
    queryKey: ['series', seriesId],
    queryFn: async () => (await seriesApi.get(seriesId)).data,
  })

  const { data: summary } = useQuery({
    queryKey: ['series-summary', seriesId],
    queryFn: async () => (await seriesApi.summary(seriesId)).data,
    retry: false,
  })

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
        <Button variant='ghost' size='sm' className='w-fit rounded-full' asChild>
          <Link to='/series'>
            <ArrowLeftIcon className='me-1 h-4 w-4' /> {t('backToCatalog')}
          </Link>
        </Button>
        <CmsPageHeader
          eyebrow={t('eyebrow')}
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
              <Button variant='outline' className='rounded-full' asChild>
                <Link to='/series'>{t('backToCatalog')}</Link>
              </Button>
              <Button className='rounded-full' onClick={() => refetch()}>
                {t('tryAgain')}
              </Button>
            </div>
          </div>
        ) : (
          <SeriesEditForm key={series.id} series={series} onSaved={() => refetch()} />
        )}
      </Main>
    </>
  )
}
