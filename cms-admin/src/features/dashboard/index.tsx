import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { contentProvidersApi, dashboardApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useAuthStore } from '@/stores/auth-store'
import { formatCount } from './lib/chart-data'
import { ChapterPipelineChart } from './components/chapter-pipeline-chart'
import { ContentVolumeChart } from './components/content-volume-chart'
import { DashboardKpiStrip } from './components/dashboard-kpi-strip'
import { PendingReviewsPanel } from './components/pending-reviews-panel'

export function Dashboard() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const { t } = useTranslation('dashboard')
  const { t: tc } = useTranslation('common')
  const cpIds = useAuthStore((s) => s.auth.user?.cpIds)
  const scopedCpId = cpIds?.[0]

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => (await dashboardApi.stats()).data,
  })

  const { data: cpStats } = useQuery({
    queryKey: ['dashboard-cp-stats', scopedCpId],
    queryFn: async () => (await dashboardApi.cpStats(scopedCpId!)).data,
    enabled: !!scopedCpId,
  })

  const { data: pending = [], isLoading: pendingLoading } = useQuery({
    queryKey: ['dashboard-pending'],
    queryFn: async () => {
      const data = (await dashboardApi.pendingChapters()).data
      return Array.isArray(data) ? data : []
    },
  })

  const exportCpCsv = async () => {
    const res = await contentProvidersApi.exportCsv()
    const url = URL.createObjectURL(res.data as Blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'content-providers.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <Header>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <CmsPageHeader
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('description')}
          actions={
            <Button
              variant='outline'
              className='rounded-full'
              size='sm'
              onClick={exportCpCsv}
            >
              <Download className='me-2 h-4 w-4' /> {t('exportCpCsv')}
            </Button>
          }
        />

        <DashboardKpiStrip stats={stats} loading={statsLoading} />

        {scopedCpId && cpStats && (
          <BezelCard padding='sm' innerClassName='flex flex-wrap gap-x-8 gap-y-2 px-5 py-4 text-sm'>
            <span className='text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground'>
              {t('cpScope')}
            </span>
            <span>
              {tc('series')}{' '}
              <strong className='font-mono tabular-nums'>
                {formatCount(cpStats.seriesCount)}
              </strong>
            </span>
            <span>
              {tc('chapters')}{' '}
              <strong className='font-mono tabular-nums'>
                {formatCount(cpStats.chapterCount)}
              </strong>
            </span>
            <span>
              {tc('published')}{' '}
              <strong className='font-mono tabular-nums'>
                {formatCount(cpStats.publishedCount)}
              </strong>
            </span>
            <span>
              {tc('pending')}{' '}
              <strong className='font-mono tabular-nums'>
                {formatCount(cpStats.pendingCount)}
              </strong>
            </span>
          </BezelCard>
        )}

        {statsLoading ? (
          <div className='grid gap-6 lg:grid-cols-12'>
            <div className='lg:col-span-5'>
              <div className='h-[420px] animate-pulse rounded-[1.75rem] bg-muted/30' />
            </div>
            <div className='lg:col-span-7'>
              <div className='h-[420px] animate-pulse rounded-[1.75rem] bg-muted/30' />
            </div>
          </div>
        ) : (
          <div className='grid gap-6 lg:grid-cols-12 lg:items-stretch'>
            <div className='lg:col-span-5'>
              <ChapterPipelineChart stats={stats} />
            </div>
            <div className='lg:col-span-7'>
              <ContentVolumeChart stats={stats} />
            </div>
          </div>
        )}

        <PendingReviewsPanel items={pending} loading={pendingLoading} />
      </Main>
    </>
  )
}
