import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/auth-store'
import { contentProvidersApi, dashboardApi, taxonomyApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useAnyPermission, usePermission } from '@/hooks/usePermission'
import { Button } from '@/components/ui/button'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { DashboardAnalyticsFilters } from './components/dashboard-analytics-filters'
import { DashboardCompletionDonut } from './components/dashboard-completion-donut'
import { DashboardKpiStrip } from './components/dashboard-kpi-strip'
import { DashboardTimeFilter } from './components/dashboard-time-filter'
import { DashboardTopSeriesTable } from './components/dashboard-top-series-table'
import { DashboardOutputChart } from './components/dashboard-output-chart'
import { DashboardUserActivityChart } from './components/dashboard-user-activity-chart'
import { PAIRED_CHART_HEIGHT } from './components/dashboard-paired-chart-shell'
import { DashboardViewsAreaChart } from './components/dashboard-views-area-chart'
import { formatCount } from './lib/chart-data'
import type { DashboardFilters } from './components/dashboard-analytics-filters'

const EMPTY_POINTS = [] as const
const CHART_HEIGHT = PAIRED_CHART_HEIGHT

function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      {children}
    </>
  )
}

export function Dashboard() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const { t } = useTranslation('dashboard')
  const { t: tc } = useTranslation('common')
  const cpIds = useAuthStore((s) => s.auth.user?.cpIds)
  const scopedCpId = cpIds?.[0]

  const canViewAnalytics = useAnyPermission([
    'analytics.view',
    'analytics.view_own_cp',
  ])
  const canViewGlobalUsers = usePermission('analytics.view')

  const [filters, setFilters] = useState<DashboardFilters>({
    days: 14,
    format: '',
    genreId: '',
  })

  const analyticsParams = useMemo(
    () => ({
      days: filters.days,
      ...(filters.format ? { format: filters.format } : {}),
      ...(filters.genreId ? { genreId: filters.genreId } : {}),
    }),
    [filters]
  )

  const { data: genresData } = useQuery({
    queryKey: ['taxonomy-options'],
    queryFn: async () => (await taxonomyApi.listOptions()).data,
    enabled: canViewAnalytics,
  })

  const { data: kpi, isLoading: kpiLoading } = useQuery({
    queryKey: ['dashboard-kpi', analyticsParams],
    queryFn: async () => (await dashboardApi.kpi(analyticsParams)).data,
    enabled: canViewAnalytics,
  })

  const { data: cpStats } = useQuery({
    queryKey: ['dashboard-cp-stats', scopedCpId],
    queryFn: async () => (await dashboardApi.cpStats(scopedCpId!)).data,
    enabled: canViewAnalytics && !!scopedCpId,
  })

  const { data: viewsTrend, isLoading: viewsLoading } = useQuery({
    queryKey: ['dashboard-views-trend', analyticsParams],
    queryFn: async () => (await dashboardApi.viewsTrend(analyticsParams)).data,
    enabled: canViewAnalytics,
  })

  const { data: completionRate, isLoading: completionLoading } = useQuery({
    queryKey: ['dashboard-completion-rate', analyticsParams],
    queryFn: async () =>
      (await dashboardApi.completionRate(analyticsParams)).data,
    enabled: canViewAnalytics,
  })

  const { data: outputTrend, isLoading: outputLoading } = useQuery({
    queryKey: ['dashboard-output-trend', analyticsParams],
    queryFn: async () => (await dashboardApi.outputTrend(analyticsParams)).data,
    enabled: canViewAnalytics,
  })

  const { data: topSeries, isLoading: topLoading } = useQuery({
    queryKey: ['dashboard-top-series', analyticsParams],
    queryFn: async () =>
      (await dashboardApi.topSeries({ ...analyticsParams, limit: 10 })).data,
    enabled: canViewAnalytics,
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

  if (!canViewAnalytics) {
    return (
      <DashboardShell>
        <Main className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
          <CmsPageHeader
            title={t('noAccessTitle')}
            description={t('noAccessDescription')}
          />
        </Main>
      </DashboardShell>
    )
  }

  const viewsSeries = viewsTrend?.series ?? [...EMPTY_POINTS]
  const viewsChapter = viewsTrend?.chapter ?? [...EMPTY_POINTS]
  const topItems = topSeries?.items ?? []

  return (
    <DashboardShell>
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-6 md:gap-6 md:px-6 md:py-8'
      >
        <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
          <CmsPageHeader
            title={t('title')}
            description={t('description')}
            className='[&_h1]:text-2xl [&_h1]:md:text-3xl [&_p]:text-sm'
          />
          <div className='flex flex-wrap items-center gap-2 lg:pt-1'>
            <DashboardTimeFilter
              days={filters.days}
              onChange={(days) => setFilters((f) => ({ ...f, days }))}
            />
            <DashboardAnalyticsFilters
              filters={filters}
              genres={genresData?.genres ?? []}
              onChange={(patch) =>
                setFilters((f) => ({ ...f, ...patch }))
              }
            />
            <Button
              variant='outline'
              size='sm'
              className='rounded-full'
              onClick={exportCpCsv}
            >
              <Download className='me-2 h-4 w-4' />
              {t('exportCpCsv')}
            </Button>
          </div>
        </div>

        <DashboardKpiStrip
          data={kpi}
          loading={kpiLoading}
          globalUsers={canViewGlobalUsers}
        />

        {scopedCpId && cpStats ? (
          <BezelCard padding='sm' innerClassName='p-0'>
            <div className='grid grid-cols-2 divide-x divide-border/50 sm:grid-cols-4'>
              {(
                [
                  { label: tc('series'), value: cpStats.seriesCount },
                  { label: tc('chapters'), value: cpStats.chapterCount },
                  { label: tc('published'), value: cpStats.publishedCount },
                  { label: tc('pending'), value: cpStats.pendingCount },
                ] as const
              ).map((item) => (
                <div key={item.label} className='px-4 py-3'>
                  <p className='text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                    {item.label}
                  </p>
                  <p className='mt-1 font-mono text-lg font-semibold tracking-tight tabular-nums'>
                    {formatCount(item.value)}
                  </p>
                </div>
              ))}
            </div>
            <p className='border-t border-border/40 px-4 py-2 text-[11px] text-muted-foreground'>
              {t('cpScope')}
            </p>
          </BezelCard>
        ) : null}

        <div className='grid gap-4 lg:grid-cols-3 lg:gap-5'>
          <DashboardViewsAreaChart
            title={t('charts.views.titleShort')}
            days={filters.days}
            loading={viewsLoading}
            seriesPoints={viewsSeries}
            chapterPoints={viewsChapter}
            chartHeight={260}
          />

          <DashboardCompletionDonut
            title={t('charts.completion.titleShort')}
            days={filters.days}
            loading={completionLoading}
            data={completionRate}
          />
        </div>

        <div className='grid items-stretch gap-4 md:grid-cols-2 lg:gap-5'>
          <DashboardOutputChart
            days={filters.days}
            loading={outputLoading}
            data={outputTrend}
            chartHeight={CHART_HEIGHT}
          />

          {canViewGlobalUsers ? (
            <DashboardUserActivityChart chartHeight={CHART_HEIGHT} />
          ) : (
            <BezelCard
              padding='sm'
              className='h-full'
              innerClassName='flex h-full min-h-[360px] flex-col justify-center gap-2 p-5'
            >
              <h2 className='text-sm font-semibold tracking-tight'>
                {t('charts.dau.titleShort')}
              </h2>
              <p className='text-xs leading-relaxed text-muted-foreground'>
                {t('charts.dau.hint')}
              </p>
            </BezelCard>
          )}
        </div>

        <DashboardTopSeriesTable
          items={topItems}
          loading={topLoading}
        />
      </Main>
    </DashboardShell>
  )
}
