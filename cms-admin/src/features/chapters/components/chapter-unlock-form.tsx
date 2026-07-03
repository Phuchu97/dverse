import { BezelCard } from '@/components/cms/bezel-card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type UnlockDraft = {
  unlockType: string
  coinPrice: string
  wffDays: string
  previewPages: string
  previewPercent: string
  specialTag: string
}

type Props = {
  draft: UnlockDraft
  onChange: (patch: Partial<UnlockDraft>) => void
  disabled?: boolean
  /** Manga shows preview pages; light novel shows preview percent. */
  contentFormat?: 'manga' | 'light_novel'
}

export function ChapterUnlockForm({
  draft,
  onChange,
  disabled,
  contentFormat = 'light_novel',
}: Props) {
  const showPreviewPages = contentFormat === 'manga'
  const showPreviewPercent =
    contentFormat === 'light_novel' && draft.unlockType !== 'free'
  return (
    <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
      <h4 className='mb-3 text-sm font-semibold tracking-tight'>Unlock and preview</h4>
      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label>Unlock type</Label>
          <Select
            value={draft.unlockType}
            onValueChange={(v) =>
              onChange({
                unlockType: v,
                ...(v === 'free' ? { previewPercent: '' } : {}),
              })
            }
            disabled={disabled}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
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
        {draft.unlockType === 'coin' && (
          <div className='grid gap-2'>
            <Label>Coin price</Label>
            <Input
              type='number'
              className='w-full'
              value={draft.coinPrice}
              disabled={disabled}
              onChange={(e) => onChange({ coinPrice: e.target.value })}
            />
          </div>
        )}
        {draft.unlockType === 'wff' && (
          <div className='grid gap-2'>
            <Label>WFF days</Label>
            <Input
              type='number'
              className='w-full'
              value={draft.wffDays}
              disabled={disabled}
              onChange={(e) => onChange({ wffDays: e.target.value })}
            />
          </div>
        )}
        {showPreviewPages && (
          <div className='grid gap-2'>
            <Label>Preview pages</Label>
            <Input
              type='number'
              className='w-full'
              value={draft.previewPages}
              disabled={disabled}
              onChange={(e) => onChange({ previewPages: e.target.value })}
            />
          </div>
        )}
        {showPreviewPercent && (
          <div className='grid gap-2'>
            <Label>Preview %</Label>
            <Input
              type='number'
              step='1'
              min={1}
              max={99}
              className='w-full'
              value={draft.previewPercent}
              disabled={disabled}
              onChange={(e) => onChange({ previewPercent: e.target.value })}
            />
          </div>
        )}
        <div className='grid gap-2'>
          <Label>Special tag</Label>
          <Select
            value={draft.specialTag || 'none'}
            onValueChange={(v) => onChange({ specialTag: v === 'none' ? '' : v })}
            disabled={disabled}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>None</SelectItem>
              <SelectItem value='vip'>VIP</SelectItem>
              <SelectItem value='bonus'>Bonus</SelectItem>
              <SelectItem value='event'>Event</SelectItem>
              <SelectItem value='finale'>Finale</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </BezelCard>
  )
}
