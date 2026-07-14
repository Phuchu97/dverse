import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  DateTimePicker,
  toIsoDatetime,
} from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  const [selected, setSelected] = useState<Date | undefined>()

  useEffect(() => {
    if (!open) setSelected(undefined)
  }, [open])

  const iso = toIsoDatetime(selected)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='rounded-2xl sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('scheduleTitle')}</DialogTitle>
        </DialogHeader>
        <div className='grid gap-2 py-2'>
          <Label>{t('publishAt')}</Label>
          <DateTimePicker
            selected={selected}
            onSelect={setSelected}
            disablePast
            clearable
          />
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {tc('cancel')}
          </Button>
          <Button
            disabled={!iso || loading}
            onClick={() => onConfirm(iso)}
          >
            {t('schedule')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
