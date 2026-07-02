import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SeriesList } from '@/features/series'

const seriesSearchSchema = z.object({
  page: z.number().optional().catch(1),
  pageSize: z.number().optional().catch(20),
  search: z.string().optional().catch(''),
  status: z.string().optional().catch(''),
  cpId: z.string().optional().catch(''),
  format: z.string().optional().catch(''),
  genreId: z.string().optional().catch(''),
  isArchived: z.string().optional().catch(''),
  sort: z.string().optional().catch('created_desc'),
})

export const Route = createFileRoute('/_authenticated/series/')({
  validateSearch: seriesSearchSchema,
  component: SeriesList,
})
