import { createFileRoute } from '@tanstack/react-router'
import { SystemCachePage } from '@/features/system'

export const Route = createFileRoute('/_authenticated/system/cache')({
  component: SystemCachePage,
})
