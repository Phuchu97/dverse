import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (scheduledAt: string) => void
  loading?: boolean
}

export function ChapterScheduleDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
}: Props) {
  const { t } = useTranslation('chapters', { keyPrefix: 'dialogs' })
  const { t: tc } = useTranslation('common')
  const [datetime, setDatetime] = useState('')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='rounded-2xl sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('scheduleTitle')}</DialogTitle>
        </DialogHeader>
        <div className='grid gap-2 py-2'>
          <Label>{t('publishAt')}</Label>
          <Input
            type='datetime-local'
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant='outline' className='rounded-full' onClick={() => onOpenChange(false)}>
            {tc('cancel')}
          </Button>
          <Button
            className='rounded-full'
            disabled={!datetime || loading}
            onClick={() => onConfirm(new Date(datetime).toISOString())}
          >
            {t('schedule')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
