import { useQuery } from '@tanstack/react-query'
import { format, isValid } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { BezelCard } from '@/components/cms/bezel-card'
import { chaptersApi } from '@/lib/api'

type Props = { chapterId: string }

function formatVersionDate(value: string | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (!isValid(date)) return '—'
  return format(date, 'dd MMM yyyy, HH:mm')
}

export function ChapterVersionPanel({ chapterId }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'version' })

  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['chapter-versions', chapterId],
    queryFn: async () => (await chaptersApi.versions(chapterId)).data,
    retry: false,
  })

  return (
    <BezelCard>
      <h3 className='mb-4 text-sm font-medium'>{t('title')}</h3>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>{t('loading')}</p>
      ) : versions.length === 0 ? (
        <p className='text-sm text-muted-foreground'>{t('empty')}</p>
      ) : (
        <ul className='divide-y divide-border/60'>
          {versions.map((version) => (
            <li
              key={version.id}
              className='flex items-baseline justify-between gap-2 py-3 text-sm'
            >
              <span className='font-mono font-medium tabular-nums'>
                v{version.versionNo}
              </span>
              <time className='text-xs text-muted-foreground tabular-nums'>
                {formatVersionDate(version.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </BezelCard>
  )
}
