import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { layoutApi, type Banner } from '@/lib/api/layout'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SeriesImageUploadField } from '@/features/series/components/series-image-upload-field'

type FormValues = {
  title: string
  subtitle: string
  imageUrl: string
  linkType: 'external' | 'series'
  linkUrl: string
  seriesId: string
  sortOrder: number
  startsAt: string
  endsAt: string
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: Banner | null
  onSuccess: () => void
}

function toLocalDatetime(value?: string) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalDatetime(value: string) {
  if (!value) return undefined
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

export function BannerFormDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: Props) {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const isEdit = !!item

  const form = useForm<FormValues>({
    defaultValues: {
      title: '',
      subtitle: '',
      imageUrl: '',
      linkType: 'external',
      linkUrl: '',
      seriesId: '',
      sortOrder: 0,
      startsAt: '',
      endsAt: '',
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      title: item?.title ?? '',
      subtitle: item?.subtitle ?? '',
      imageUrl: item?.imageUrl ?? '',
      linkType: item?.linkType ?? 'external',
      linkUrl: item?.linkUrl ?? '',
      seriesId: item?.seriesId ?? '',
      sortOrder: item?.sortOrder ?? 0,
      startsAt: toLocalDatetime(item?.startsAt),
      endsAt: toLocalDatetime(item?.endsAt),
    })
  }, [open, item, form])

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        title: values.title.trim(),
        subtitle: values.subtitle.trim(),
        imageUrl: values.imageUrl.trim(),
        linkType: values.linkType,
        linkUrl: values.linkType === 'external' ? values.linkUrl.trim() : '',
        seriesId:
          values.linkType === 'series' && values.seriesId
            ? values.seriesId
            : undefined,
        position: 'home_hero',
        platform: 'web',
        sortOrder: values.sortOrder,
        startsAt: fromLocalDatetime(values.startsAt),
        endsAt: fromLocalDatetime(values.endsAt),
      }
      if (isEdit) return layoutApi.updateBanner(item!.id, payload)
      return layoutApi.createBanner(payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? t('banner.updated') : t('banner.created'))
      onSuccess()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('banner.edit') : t('banner.add')}
          </DialogTitle>
        </DialogHeader>
        <form
          className='grid gap-4'
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <div className='grid gap-2'>
            <Label>{t('banner.fields.title')}</Label>
            <Input {...form.register('title', { required: true })} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('banner.fields.subtitle')}</Label>
            <Input {...form.register('subtitle')} />
          </div>
          <SeriesImageUploadField
            label={t('banner.fields.image')}
            description={t('banner.fields.imageDesc')}
            value={form.watch('imageUrl')}
            onChange={(url) => form.setValue('imageUrl', url)}
            aspect='banner'
            required
            embedded
          />
          <div className='grid gap-2'>
            <Label>{t('banner.fields.linkType')}</Label>
            <Select
              value={form.watch('linkType')}
              onValueChange={(v) =>
                form.setValue('linkType', v as 'external' | 'series')
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='external'>
                  {t('banner.linkTypes.external')}
                </SelectItem>
                <SelectItem value='series'>
                  {t('banner.linkTypes.series')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.watch('linkType') === 'external' ? (
            <div className='grid gap-2'>
              <Label>{t('banner.fields.linkUrl')}</Label>
              <Input
                placeholder='https://... hoặc /tim-kiem'
                {...form.register('linkUrl')}
              />
            </div>
          ) : (
            <div className='grid gap-2'>
              <Label>{t('banner.fields.seriesId')}</Label>
              <Input placeholder='UUID series' {...form.register('seriesId')} />
            </div>
          )}
          <div className='grid grid-cols-2 gap-3'>
            <div className='grid gap-2'>
              <Label>{t('banner.fields.sortOrder')}</Label>
              <Input
                type='number'
                {...form.register('sortOrder', { valueAsNumber: true })}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t('banner.fields.startsAt')}</Label>
              <Input type='datetime-local' {...form.register('startsAt')} />
            </div>
          </div>
          <div className='grid gap-2'>
            <Label>{t('banner.fields.endsAt')}</Label>
            <Input type='datetime-local' {...form.register('endsAt')} />
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
            >
              {tc('cancel')}
            </Button>
            <Button
              type='submit'
              disabled={mutation.isPending || !form.watch('imageUrl')}
            >
              {tc('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
