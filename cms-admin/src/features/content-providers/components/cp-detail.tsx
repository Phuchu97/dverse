import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { contentProvidersApi } from '@/lib/api'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'

type Props = { cpId: string }

export function CPDetail({ cpId }: Props) {
  const containerRef = useGsapEntrance<HTMLDivElement>()

  const { data: cp, isLoading } = useQuery({
    queryKey: ['content-provider', cpId],
    queryFn: async () => (await contentProvidersApi.get(cpId)).data,
  })

  const { data: summary } = useQuery({
    queryKey: ['cp-summary', cpId],
    queryFn: async () => (await contentProvidersApi.summary(cpId)).data,
  })

  const { data: storage } = useQuery({
    queryKey: ['cp-storage', cpId],
    queryFn: async () => (await contentProvidersApi.storageStats(cpId)).data,
  })

  const contractWarning =
    cp?.contractExpireAt &&
    new Date(cp.contractExpireAt) < new Date(Date.now() + 30 * 86400000)

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main ref={containerRef} className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <Button variant='ghost' size='sm' className='w-fit -ms-2' asChild>
          <Link to='/content-providers'><ArrowLeft className='me-1 h-4 w-4' /> Back</Link>
        </Button>
        {isLoading ? (
          <Skeleton className='h-48 w-full' />
        ) : (
          <>
            <div className='flex items-center gap-3'>
              <h2 className='text-2xl font-bold'>{cp?.name}</h2>
              <Badge>{cp?.status}</Badge>
              {contractWarning && (
                <Badge variant='destructive'>Contract expiring soon</Badge>
              )}
            </div>
            <div className='grid gap-4 md:grid-cols-4'>
              <Card>
                <CardHeader className='pb-2'><CardTitle className='text-sm'>Series</CardTitle></CardHeader>
                <CardContent className='text-2xl font-bold'>{summary?.seriesCount ?? 0}</CardContent>
              </Card>
              <Card>
                <CardHeader className='pb-2'><CardTitle className='text-sm'>Chapters</CardTitle></CardHeader>
                <CardContent className='text-2xl font-bold'>{summary?.chapterCount ?? 0}</CardContent>
              </Card>
              <Card>
                <CardHeader className='pb-2'><CardTitle className='text-sm'>Published</CardTitle></CardHeader>
                <CardContent className='text-2xl font-bold'>{summary?.publishedCount ?? 0}</CardContent>
              </Card>
              <Card>
                <CardHeader className='pb-2'><CardTitle className='text-sm'>Storage</CardTitle></CardHeader>
                <CardContent className='text-2xl font-bold'>
                  {storage ? `${Math.round(storage.storageKb / 1024)} MB` : '—'}
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
              <CardContent className='text-muted-foreground space-y-1'>
                <p>{cp?.contactEmail || '—'}</p>
                <p>{cp?.contactPhone || '—'}</p>
                <p>Revenue share: {cp?.revenueSharePercent ?? '—'}%</p>
              </CardContent>
            </Card>
          </>
        )}
      </Main>
    </>
  )
}
