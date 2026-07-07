import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation('chapters', { keyPrefix: 'unlock' })
  const { t: tf } = useTranslation('chapters', { keyPrefix: 'form' })
  const { t: tu } = useTranslation('chapters', { keyPrefix: 'unlockTypes' })
  const { t: ts } = useTranslation('chapters', { keyPrefix: 'specialTags' })

  const showPreviewPages = contentFormat === 'manga'
  const showPreviewPercent =
    contentFormat === 'light_novel' && draft.unlockType !== 'free'

  return (
    <BezelCard padding='sm' innerClassName='p-4 sm:p-5'>
      <h4 className='mb-3 text-sm font-semibold tracking-tight'>{t('title')}</h4>
      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label>{t('unlockType')}</Label>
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
              <SelectItem value='free'>{tu('free')}</SelectItem>
              <SelectItem value='coin'>{tu('coinShort')}</SelectItem>
              <SelectItem value='wff'>{tu('wff')}</SelectItem>
              <SelectItem value='ticket'>{tu('ticket')}</SelectItem>
              <SelectItem value='locked'>{tu('locked')}</SelectItem>
              <SelectItem value='vip'>{tu('vip')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {draft.unlockType === 'coin' && (
          <div className='grid gap-2'>
            <Label>{tf('coinPrice')}</Label>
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
            <Label>{t('wffDays')}</Label>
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
            <Label>{tf('previewPages')}</Label>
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
            <Label>{tf('previewPercent')}</Label>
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
          <Label>{tf('specialTag')}</Label>
          <Select
            value={draft.specialTag || 'none'}
            onValueChange={(v) => onChange({ specialTag: v === 'none' ? '' : v })}
            disabled={disabled}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='none'>{ts('none')}</SelectItem>
              <SelectItem value='vip'>{ts('vip')}</SelectItem>
              <SelectItem value='bonus'>{ts('bonus')}</SelectItem>
              <SelectItem value='event'>{ts('event')}</SelectItem>
              <SelectItem value='finale'>{ts('finale')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </BezelCard>
  )
}
