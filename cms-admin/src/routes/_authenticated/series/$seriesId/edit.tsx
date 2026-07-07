import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SeriesEdit } from '@/features/series/series-edit'
import { seriesApi } from '@/lib/api'
import { Button } from '@/components/ui/button'

function SeriesEditRouteError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation('series', { keyPrefix: 'edit' })

  return (
    <div className='mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center'>
      <p className='text-lg font-medium'>{t('loadErrorTitle')}</p>
      <p className='text-sm text-muted-foreground'>
        {error.message || t('loadErrorDesc')}
      </p>
      <div className='flex gap-3'>
        <Button variant='outline' className='rounded-full' asChild>
          <Link to='/series'>{t('backToCatalog')}</Link>
        </Button>
        <Button className='rounded-full' onClick={() => reset()}>
          {t('tryAgain')}
        </Button>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/_authenticated/series/$seriesId/edit')({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['series', params.seriesId],
      queryFn: async () => (await seriesApi.get(params.seriesId)).data,
    })
  },
  errorComponent: SeriesEditRouteError,
  component: function SeriesEditRoute() {
    const { seriesId } = Route.useParams()
    return <SeriesEdit seriesId={seriesId} />
  },
})
