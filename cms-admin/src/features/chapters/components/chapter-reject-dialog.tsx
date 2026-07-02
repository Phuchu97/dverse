import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (reason: string) => void
  loading?: boolean
}

export function ChapterRejectDialog({
  open,
  onOpenChange,
  onConfirm,
  loading,
}: Props) {
  const [reason, setReason] = useState('')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='rounded-2xl sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Reject chapter</DialogTitle>
        </DialogHeader>
        <div className='grid gap-2 py-2'>
          <Label>Reason for revision</Label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder='Specify what needs to change before approval.'
          />
        </div>
        <DialogFooter>
          <Button variant='outline' className='rounded-full' onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className='rounded-full'
            disabled={!reason.trim() || loading}
            onClick={() => onConfirm(reason.trim())}
          >
            Send back to draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
