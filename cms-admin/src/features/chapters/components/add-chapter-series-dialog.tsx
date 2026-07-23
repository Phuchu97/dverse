import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SeriesPicker } from '@/components/series-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddChapterSeriesDialog({ open, onOpenChange }: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'global.addChapter' })
  const { t: tc } = useTranslation('common')
  const navigate = useNavigate()
  const [seriesId, setSeriesId] = useState('')

  useEffect(() => {
    if (!open) setSeriesId('')
  }, [open])

  const handleSubmit = () => {
    if (!seriesId) return
    onOpenChange(false)
    navigate({
      to: '/series/$seriesId/chapters/new',
      params: { seriesId },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <div className='grid gap-2 py-2'>
          <Label>{t('seriesLabel')}</Label>
          <SeriesPicker
            value={seriesId}
            onChange={setSeriesId}
            enabled={open}
          />
        </div>

        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button type='button' disabled={!seriesId} onClick={handleSubmit}>
            {t('continue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
