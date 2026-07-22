import { createFileRoute, redirect } from '@tanstack/react-router'
import { MetadataTypePage } from '@/features/metadata'
import {
  DEFAULT_METADATA_TYPE,
  isMetadataType,
} from '@/features/metadata/config'

export const Route = createFileRoute('/_authenticated/metadata/$type')({
  beforeLoad: ({ params }) => {
    if (!isMetadataType(params.type)) {
      throw redirect({
        to: '/metadata/$type',
        params: { type: DEFAULT_METADATA_TYPE },
      })
    }
  },
  component: function MetadataTypeRoute() {
    const { type } = Route.useParams()
    return <MetadataTypePage type={type} />
  },
})
