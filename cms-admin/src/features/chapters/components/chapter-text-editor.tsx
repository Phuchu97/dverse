import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { chaptersApi } from '@/lib/api'

type Props = { chapterId: string }

export function ChapterTextEditor({ chapterId }: Props) {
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
    onSuccess: () => toast.success('Text content saved'),
    onError: () => toast.error('Save failed'),
  })

  const importTxt = async (file: File) => {
    const text = await file.text()
    setContent(text)
  }

  return (
    <div className='space-y-3'>
      <div className='flex items-center justify-between'>
        <h4 className='text-sm font-medium'>Light novel text</h4>
        <label className='cursor-pointer text-xs text-muted-foreground hover:text-foreground'>
          Import .txt
          <input type='file' accept='.txt,text/plain' className='hidden' onChange={(e) => e.target.files?.[0] && importTxt(e.target.files[0])} />
        </label>
      </div>
      {isLoading ? (
        <p className='text-sm text-muted-foreground'>Loading content...</p>
      ) : (
        <Textarea
          className='min-h-[280px] font-mono text-sm leading-relaxed'
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder='# Chapter title'
        />
      )}
      <Button
        size='sm'
        className='rounded-full'
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
      >
        Save text
      </Button>
    </div>
  )
}
