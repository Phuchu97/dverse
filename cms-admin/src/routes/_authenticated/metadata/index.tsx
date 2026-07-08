import { createFileRoute } from '@tanstack/react-router'
import { MetadataManagement } from '@/features/metadata'

export const Route = createFileRoute('/_authenticated/metadata/')({
  component: MetadataManagement,
})
