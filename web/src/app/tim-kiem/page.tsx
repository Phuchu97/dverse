import { Suspense } from 'react'
import { SearchView } from '@/components/search/search-view'

type Props = {
  searchParams: Promise<{ q?: string }>
}

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted">Đang tải...</div>}>
      <SearchView initialQuery={q ?? ''} />
    </Suspense>
  )
}
