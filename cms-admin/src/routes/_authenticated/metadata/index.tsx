import { createFileRoute, redirect } from '@tanstack/react-router'
import { DEFAULT_METADATA_TYPE } from '@/features/metadata/config'

export const Route = createFileRoute('/_authenticated/metadata/')({
  beforeLoad: () => {
    throw redirect({ to: '/metadata/$type', params: { type: DEFAULT_METADATA_TYPE } })
  },
})
