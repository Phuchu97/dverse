import { Skeleton } from '@/components/ui/skeleton'

export default function ChapterLoading() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8">
      <Skeleton className="mx-auto h-6 w-64 max-w-full" />
      <Skeleton className="mt-6 h-[60vh] w-full" />
      <Skeleton className="h-[40vh] w-full" />
    </div>
  )
}
