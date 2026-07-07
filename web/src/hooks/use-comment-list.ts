'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { appApi } from '@/lib/api/app'
import { commentQueryKey, type CommentTarget } from '@/lib/comment-target'

export const COMMENT_PAGE_SIZE = 10

export function useCommentList(
  target: CommentTarget,
  sort: 'newest' | 'oldest',
  enabled = true
) {
  const query = useInfiniteQuery({
    queryKey: commentQueryKey(target, sort),
    queryFn: ({ pageParam }) =>
      appApi.listComments(target, {
        sort,
        page: pageParam,
        limit: COMMENT_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.items.length, 0)
      return loaded < lastPage.total ? allPages.length + 1 : undefined
    },
    enabled,
  })

  const items = query.data?.pages.flatMap((page) => page.items) ?? []
  const total = query.data?.pages[0]?.total ?? 0
  const hasMore = items.length < total

  return {
    ...query,
    items,
    total,
    hasMore,
  }
}
