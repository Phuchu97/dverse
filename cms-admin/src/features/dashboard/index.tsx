import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { contentProvidersApi, dashboardApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { useAuthStore } from '@/stores/auth-store'

export function Dashboard() {
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const cpIds = useAuthStore((s) => s.auth.user?.cpIds ?? [])
  const scopedCpId = cpIds[0]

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
    queryFn: async () => (await dashboardApi.pendingChapters()).data,
  })

  const statCards = [
    { label: 'Series', value: stats?.seriesCount ?? 0 },
    { label: 'Chapters', value: stats?.chapterCount ?? 0 },
    { label: 'Published', value: stats?.publishedCount ?? 0 },
    { label: 'Pending Review', value: stats?.pendingCount ?? 0 },
    { label: 'Active CPs', value: stats?.cpCount ?? 0 },
    { label: 'App Users', value: stats?.appUserCount ?? 0 },
  ]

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

      <Main>
        <div ref={containerRef} className='space-y-6'>
          <div className='flex justify-between items-end'>
            <div>
              <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
              <p className='text-muted-foreground'>DVERSE CMS overview</p>
            </div>
            <Button variant='outline' size='sm' onClick={exportCpCsv}>
              <Download className='me-2 h-4 w-4' /> Export CP CSV
            </Button>
          </div>

          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3' data-stagger-rows>
            {statsLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className='h-28 w-full' />
                ))
              : statCards.map((s) => (
                  <Card key={s.label}>
                    <CardHeader className='pb-2'>
                      <CardTitle className='text-sm font-medium'>{s.label}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='text-3xl font-bold'>{s.value}</div>
                    </CardContent>
                  </Card>
                ))}
          </div>

          {scopedCpId && cpStats && (
            <Card>
              <CardHeader>
                <CardTitle className='text-sm'>Your CP Stats</CardTitle>
              </CardHeader>
              <CardContent className='flex gap-6 text-sm'>
                <span>Series: <strong>{cpStats.seriesCount}</strong></span>
                <span>Chapters: <strong>{cpStats.chapterCount}</strong></span>
                <span>Published: <strong>{cpStats.publishedCount}</strong></span>
                <span>Pending: <strong>{cpStats.pendingCount}</strong></span>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Pending Chapter Reviews</CardTitle>
              <CardDescription>Chapters awaiting moderation</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingLoading ? (
                <Skeleton className='h-32 w-full' />
              ) : pending.length === 0 ? (
                <p className='text-sm text-muted-foreground'>No pending chapters</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Chapter</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Series</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pending.map((ch) => (
                      <TableRow key={ch.id}>
                        <TableCell>#{ch.chapterNumber}</TableCell>
                        <TableCell>
                          <Badge variant='outline'>{ch.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Link
                            to='/series/$seriesId/chapters'
                            params={{ seriesId: ch.seriesId }}
                            className='text-primary hover:underline'
                          >
                            View series
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
