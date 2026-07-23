import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DateTimePicker, toIsoDatetime } from '@/components/date-picker'
import { SeriesPicker } from '@/components/series-picker'
import {
  systemApi,
  type CampaignAudience,
  type NotificationCampaign,
} from '@/lib/api/system'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const AUDIENCES: CampaignAudience[] = ['all', 'registered', 'series_followers']

type ScheduleMode = 'now' | 'scheduled'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: NotificationCampaign | null
  onSuccess: () => void
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: Props) {
  const { t } = useTranslation('system')
  const { t: tc } = useTranslation('common')

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [audienceType, setAudienceType] = useState<CampaignAudience>('all')
  const [seriesId, setSeriesId] = useState('')
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('now')
  const [scheduledAt, setScheduledAt] = useState<Date | undefined>()

  useEffect(() => {
    if (!open) return
    setTitle(item?.title ?? '')
    setBody(item?.body ?? '')
    setLinkUrl(item?.linkUrl ?? '')
    setAudienceType(item?.audienceType ?? 'all')
    setSeriesId(item?.audienceSeriesId ?? '')
    if (item?.scheduledAt) {
      setScheduleMode('scheduled')
      setScheduledAt(new Date(item.scheduledAt))
    } else {
      setScheduleMode('now')
      setScheduledAt(undefined)
    }
  }, [open, item])

  const buildPayload = () => {
    const sendNow = scheduleMode === 'now'
    const scheduledIso = scheduleMode === 'scheduled' ? toIsoDatetime(scheduledAt) : null
    return {
      title: title.trim(),
      body: body.trim(),
      linkUrl: linkUrl.trim() || undefined,
      audienceType,
      audienceSeriesId:
        audienceType === 'series_followers' ? seriesId || null : null,
      scheduledAt: sendNow ? null : scheduledIso || null,
      sendNow,
    }
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      item
        ? systemApi.updateCampaign(item.id, buildPayload())
        : systemApi.createCampaign(buildPayload()),
    onSuccess: () => {
      toast.success(item ? t('campaign.updated') : t('campaign.created'))
      onOpenChange(false)
      onSuccess()
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const valid =
    title.trim() !== '' &&
    body.trim() !== '' &&
    (audienceType !== 'series_followers' || seriesId !== '') &&
    (scheduleMode === 'now' || Boolean(toIsoDatetime(scheduledAt)))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {item ? t('campaign.edit') : t('campaign.add')}
          </DialogTitle>
        </DialogHeader>
        <div className='grid gap-4'>
          <div className='grid gap-2'>
            <Label>{t('campaign.fields.title')}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('campaign.fields.body')}</Label>
            <Textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <div className='grid gap-2'>
            <Label>{t('campaign.fields.linkUrl')}</Label>
            <Input
              value={linkUrl}
              placeholder='/truyen/slug hoặc https://…'
              onChange={(e) => setLinkUrl(e.target.value)}
            />
          </div>
          <div className='grid gap-2'>
            <Label>{t('campaign.fields.audience')}</Label>
            <Select
              value={audienceType}
              onValueChange={(v) => setAudienceType(v as CampaignAudience)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AUDIENCES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {t(`campaign.audience.${a}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {audienceType === 'series_followers' && (
            <div className='grid gap-2'>
              <Label>{t('campaign.fields.series')}</Label>
              <SeriesPicker
                value={seriesId}
                onChange={setSeriesId}
                enabled={open && audienceType === 'series_followers'}
                placeholder={t('campaign.fields.series')}
                searchPlaceholder={t('campaign.fields.seriesSearch')}
              />
            </div>
          )}

          <div className='grid gap-3'>
            <Label>{t('campaign.fields.schedule')}</Label>
            <RadioGroup
              value={scheduleMode}
              onValueChange={(v) => setScheduleMode(v as ScheduleMode)}
              className='gap-3'
            >
              <label className='flex cursor-pointer items-center gap-2'>
                <RadioGroupItem value='now' id='schedule-now' />
                <span className='text-sm'>{t('campaign.scheduleMode.now')}</span>
              </label>
              <label className='flex cursor-pointer items-center gap-2'>
                <RadioGroupItem value='scheduled' id='schedule-later' />
                <span className='text-sm'>
                  {t('campaign.scheduleMode.scheduled')}
                </span>
              </label>
            </RadioGroup>
            {scheduleMode === 'scheduled' && (
              <DateTimePicker
                selected={scheduledAt}
                onSelect={setScheduledAt}
                disablePast
                clearable
              />
            )}
          </div>
        </div>
        <DialogFooter className='gap-2'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button
            type='button'
            disabled={!valid || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {item ? tc('save') : t('campaign.add')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
