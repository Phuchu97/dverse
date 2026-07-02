import { useState } from 'react'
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
  const [datetime, setDatetime] = useState('')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='rounded-2xl sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Schedule publish</DialogTitle>
        </DialogHeader>
        <div className='grid gap-2 py-2'>
          <Label>Publish at</Label>
          <Input
            type='datetime-local'
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant='outline' className='rounded-full' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className='rounded-full'
            disabled={!datetime || loading}
            onClick={() => onConfirm(new Date(datetime).toISOString())}
          >
            Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
