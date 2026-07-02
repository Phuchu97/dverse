import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { chaptersApi, type Chapter } from '@/lib/api'

type Props = { chapter: Chapter; onSaved: () => void }

export function ChapterUnlockForm({ chapter, onSaved }: Props) {
  const [unlockType, setUnlockType] = useState(chapter.unlockType || 'free')
  const [coinPrice, setCoinPrice] = useState(String(chapter.coinPrice ?? 0))
  const [wffDays, setWffDays] = useState(String(chapter.wffDays ?? ''))
  const [previewPages, setPreviewPages] = useState(String(chapter.previewPagesCount ?? ''))
  const [previewPercent, setPreviewPercent] = useState(String(chapter.previewPercent ?? ''))
  const [specialTag, setSpecialTag] = useState(chapter.specialTag ?? '')

  const saveMutation = useMutation({
    mutationFn: () =>
      chaptersApi.patch(chapter.id, {
        unlockType,
        coinPrice: parseInt(coinPrice, 10) || 0,
        wffDays: wffDays ? parseInt(wffDays, 10) : null,
        previewPagesCount: previewPages ? parseInt(previewPages, 10) : null,
        previewPercent: previewPercent ? parseFloat(previewPercent) : null,
        specialTag: specialTag || null,
      }),
    onSuccess: () => {
      toast.success('Unlock settings saved')
      onSaved()
    },
  })

  return (
    <BezelCard className='max-w-md'>
      <h4 className='mb-4 text-sm font-medium'>Unlock and preview</h4>
      <div className='grid gap-3'>
        <div className='grid gap-2'>
          <Label>Unlock type</Label>
          <Select value={unlockType} onValueChange={setUnlockType}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value='free'>Free</SelectItem>
              <SelectItem value='coin'>Coin</SelectItem>
              <SelectItem value='wff'>Wait-for-free</SelectItem>
              <SelectItem value='ticket'>Ticket</SelectItem>
              <SelectItem value='locked'>Locked</SelectItem>
              <SelectItem value='vip'>VIP</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {unlockType === 'coin' && (
          <div className='grid gap-2'>
            <Label>Coin price</Label>
            <Input type='number' value={coinPrice} onChange={(e) => setCoinPrice(e.target.value)} />
          </div>
        )}
        {unlockType === 'wff' && (
          <div className='grid gap-2'>
            <Label>WFF days</Label>
            <Input type='number' value={wffDays} onChange={(e) => setWffDays(e.target.value)} />
          </div>
        )}
        <div className='grid gap-2 sm:grid-cols-2 sm:gap-3'>
          <div className='grid gap-2'>
            <Label>Preview pages</Label>
            <Input type='number' value={previewPages} onChange={(e) => setPreviewPages(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Preview % (LN)</Label>
            <Input type='number' step='1' value={previewPercent} onChange={(e) => setPreviewPercent(e.target.value)} />
          </div>
        </div>
        <div className='grid gap-2'>
          <Label>Special tag</Label>
          <Select value={specialTag || 'none'} onValueChange={(v) => setSpecialTag(v === 'none' ? '' : v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>None</SelectItem>
              <SelectItem value='vip'>VIP</SelectItem>
              <SelectItem value='bonus'>Bonus</SelectItem>
              <SelectItem value='event'>Event</SelectItem>
              <SelectItem value='finale'>Finale</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          size='sm'
          className='w-fit rounded-full'
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
        >
          Save settings
        </Button>
      </div>
    </BezelCard>
  )
}
