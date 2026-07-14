import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { chaptersApi } from '@/lib/api'
import {
  ONESHOT_DOCUMENT_ACCEPT,
  importOneshotDocument,
} from '@/lib/import-oneshot-document'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

type Props = { chapterId: string; allowDocumentImport?: boolean }

export function ChapterTextEditor({
  chapterId,
  allowDocumentImport = false,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'editor' })
  const { t: tt } = useTranslation('chapters', { keyPrefix: 'toast' })
  const [content, setContent] = useState('')
  const [loaded, setLoaded] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['chapter-text', chapterId],
    queryFn: async () => (await chaptersApi.getTextContent(chapterId)).data,
  })

  useEffect(() => {
    if (data && !loaded) {
      setContent(data.content)
      setLoaded(true)
    }
  }, [data, loaded])

  const saveMutation = useMutation({
    mutationFn: () => chaptersApi.putTextContent(chapterId, content),
    onSuccess: () => toast.success(tt('textSaved')),
    onError: () => toast.error(tt('saveFailed')),
  })

  const importFile = async (file: File) => {
    try {
      const text = allowDocumentImport
        ? await importOneshotDocument(file)
        : await file.text()
      setContent(text)
      toast.success(tt('importSuccess', { name: file.name }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tt('importFailed'))
    }
  }

  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between'>
        <h4 className='text-sm font-medium'>{t('textTitle')}</h4>
        <label className='cursor-pointer text-xs text-muted-foreground hover:text-foreground'>
          {allowDocumentImport ? t('importOneshot') : t('importTxt')}
          <input
            type='file'
            accept={
              allowDocumentImport ? ONESHOT_DOCUMENT_ACCEPT : '.txt,text/plain'
            }
            className='hidden'
            onChange={(e) =>
              e.target.files?.[0] && importFile(e.target.files[0])
            }
          />
        </label>
      </div>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>{t('loadingContent')}</p>
      ) : (
        <Textarea
          className='min-h-[280px] font-mono text-sm leading-relaxed'
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('textPlaceholder')}
        />
      )}
      <Button
        size='sm'
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
      >
        {t('saveText')}
      </Button>
    </div>
  )
}
