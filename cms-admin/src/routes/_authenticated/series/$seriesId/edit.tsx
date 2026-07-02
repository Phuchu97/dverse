import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { SeriesEdit } from '@/features/series/series-edit'
import { seriesApi } from '@/lib/api'
import { Button } from '@/components/ui/button'

function SeriesEditRouteError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter()

  return (
    <div className='mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center'>
      <p className='text-lg font-medium'>Could not open this series</p>
      <p className='text-sm text-muted-foreground'>
        {error.message || 'The page failed to load. Try again or return to the catalog.'}
      </p>
      <div className='flex gap-3'>
        <Button variant='outline' className='rounded-full' asChild>
          <Link to='/series'>Back to catalog</Link>
        </Button>
        <Button
          className='rounded-full'
          onClick={() => {
            reset()
            void router.invalidate()
          }}
        >
          Try again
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
