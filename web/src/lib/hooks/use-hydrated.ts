'use client'

import { useSyncExternalStore } from 'react'

const emptySubscribe = () => () => {}

/**
 * true sau khi hydrate xong trên client, false khi SSR —
 * thay cho pattern `useEffect(() => setMounted(true))`.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}
