import { createFileRoute } from '@tanstack/react-router'
import { SystemAppConfigPage } from '@/features/system'

export const Route = createFileRoute('/_authenticated/system/app-config')({
  component: SystemAppConfigPage,
})
