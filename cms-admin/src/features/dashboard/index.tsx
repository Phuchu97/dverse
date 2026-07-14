import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/auth-store'
import { contentProvidersApi, dashboardApi } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { CONTENT_FORMATS, getContentFormatLabel } from '@/lib/content-format'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useAnyPermission, usePermission } from '@/hooks/usePermission'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { BezelCard } from '@/components/cms/bezel-card'
import { CmsDataTableFilterField } from '@/components/cms/cms-data-table'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { DashboardKpiStrip } from './components/dashboard-kpi-strip'
import { DashboardTrendChart } from './components/dashboard-trend-chart'
import { formatCount } from './lib/chart-data'

const EMPTY_POINTS = [] as const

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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className='text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase'>
      {children}
    </p>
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

  const [format, setFormat] = useState('')
  const [genreId, setGenreId] = useState('')
  const [days, setDays] = useState(14)

  const analyticsParams = useMemo(
    () => ({
      days,
      format: format || undefined,
      genreId: genreId || undefined,
    }),
    [days, format, genreId]
  )

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => (await taxonomyApi.listGenres()).data,
    enabled: canViewAnalytics,
  })

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => (await dashboardApi.stats()).data,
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

  const { data: outputTrend, isLoading: outputLoading } = useQuery({
    queryKey: ['dashboard-output-trend', analyticsParams],
    queryFn: async () => (await dashboardApi.outputTrend(analyticsParams)).data,
    enabled: canViewAnalytics,
  })

  const { data: dauTrend, isLoading: dauLoading } = useQuery({
    queryKey: ['dashboard-dau-trend', days],
    queryFn: async () => (await dashboardApi.dauTrend({ days })).data,
    enabled: canViewGlobalUsers,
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
        <Main className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-10 px-4 py-8 md:px-6 md:py-10'>
          <CmsPageHeader
            title={t('noAccessTitle')}
            description={t('noAccessDescription')}
          />
        </Main>
      </DashboardShell>
    )
  }

  const viewsPoints = viewsTrend?.series ?? [...EMPTY_POINTS]
  const outputPoints = outputTrend?.uploads ?? [...EMPTY_POINTS]
  const dauPoints = dauTrend?.points ?? [...EMPTY_POINTS]

  return (
    <DashboardShell>
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-10 px-4 py-8 md:gap-12 md:px-6 md:py-10'
      >
        <CmsPageHeader
          title={t('title')}
          description={t('description')}
          actions={
            <Button
              variant='outline'
              size='sm'
              className='rounded-full'
              onClick={exportCpCsv}
            >
              <Download className='me-2 h-4 w-4' />
              {t('exportCpCsv')}
            </Button>
          }
        />

        <section className='flex flex-col gap-4'>
          <div className='flex flex-wrap items-end justify-between gap-3'>
            <SectionLabel>{t('sections.snapshot')}</SectionLabel>
            {scopedCpId && cpStats ? (
              <p className='text-xs text-muted-foreground'>
                {t('cpScope')}
              </p>
            ) : null}
          </div>

          <DashboardKpiStrip stats={stats} loading={statsLoading} />

          {scopedCpId && cpStats ? (
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
              {(
                [
                  {
                    label: tc('series'),
                    value: cpStats.seriesCount,
                  },
                  {
                    label: tc('chapters'),
                    value: cpStats.chapterCount,
                  },
                  {
                    label: tc('published'),
                    value: cpStats.publishedCount,
                  },
                  {
                    label: tc('pending'),
                    value: cpStats.pendingCount,
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.label}
                  className='rounded-2xl border border-border/50 bg-foreground/2 px-4 py-3'
                >
                  <p className='text-[11px] text-muted-foreground'>{item.label}</p>
                  <p className='mt-1 font-mono text-lg font-semibold tracking-tight tabular-nums'>
                    {formatCount(item.value)}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        <section className='flex flex-col gap-5'>
          <div className='flex flex-wrap items-end justify-between gap-3'>
            <div className='space-y-1.5'>
              <SectionLabel>{t('sections.trends')}</SectionLabel>
              <p className='max-w-[55ch] text-sm leading-relaxed text-muted-foreground'>
                {t('sections.trendsDescription')}
              </p>
            </div>
          </div>

          <BezelCard
            padding='sm'
            innerClassName='grid gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3'
          >
            <CmsDataTableFilterField label={t('filters.format')}>
              <Select
                value={format || 'all'}
                onValueChange={(v) => setFormat(v === 'all' ? '' : v)}
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('filters.allFormats')}</SelectItem>
                  {CONTENT_FORMATS.map((fmt) => (
                    <SelectItem key={fmt.value} value={fmt.value}>
                      {getContentFormatLabel(fmt.value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CmsDataTableFilterField>

            <CmsDataTableFilterField label={t('filters.genre')}>
              <Select
                value={genreId || 'all'}
                onValueChange={(v) => setGenreId(v === 'all' ? '' : v)}
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>{t('filters.allGenres')}</SelectItem>
                  {genres.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CmsDataTableFilterField>

            <CmsDataTableFilterField label={t('filters.range')}>
              <Select
                value={String(days)}
                onValueChange={(v) => setDays(Number(v))}
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='7'>{t('filters.last7Days')}</SelectItem>
                  <SelectItem value='14'>{t('filters.last14Days')}</SelectItem>
                  <SelectItem value='30'>{t('filters.last30Days')}</SelectItem>
                </SelectContent>
              </Select>
            </CmsDataTableFilterField>
          </BezelCard>

          <div className='grid gap-5 lg:gap-6'>
            <DashboardTrendChart
              title={t('charts.views.titleDays', { days })}
              days={days}
              loading={viewsLoading}
              points={viewsPoints}
              series={[
                {
                  key: 'series',
                  label: t('charts.views.series'),
                  color: 'var(--chart-2)',
                },
                {
                  key: 'chapter',
                  label: t('charts.views.chapter'),
                  color: 'var(--chart-3)',
                  dashed: true,
                },
              ]}
              seriesData={{
                series: viewsTrend?.series ?? [],
                chapter: viewsTrend?.chapter ?? [],
              }}
            />

            <DashboardTrendChart
              title={t('charts.output.titleDays', { days })}
              days={days}
              loading={outputLoading}
              points={outputPoints}
              mode='grouped-bars'
              series={[
                {
                  key: 'approved',
                  label: t('charts.output.approved'),
                  color: 'var(--chart-3)',
                },
                {
                  key: 'uploads',
                  label: t('charts.output.uploads'),
                  color: 'var(--chart-2)',
                },
              ]}
              seriesData={{
                uploads: outputTrend?.uploads ?? [],
                approved: outputTrend?.approved ?? [],
              }}
            />

            {canViewGlobalUsers ? (
              <DashboardTrendChart
                title={t('charts.dau.titleDays', { days })}
                days={days}
                loading={dauLoading}
                points={dauPoints}
              />
            ) : (
              <BezelCard
                padding='sm'
                innerClassName='flex min-h-[120px] flex-col items-start justify-center gap-1.5 p-5 sm:p-6'
              >
                <SectionLabel>{t('charts.dau.title')}</SectionLabel>
                <p className='text-sm leading-relaxed text-muted-foreground'>
                  {t('charts.dau.hint')}
                </p>
              </BezelCard>
            )}
          </div>
        </section>
      </Main>
    </DashboardShell>
  )
}
