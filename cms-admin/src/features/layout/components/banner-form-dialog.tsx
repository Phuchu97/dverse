import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { layoutApi, type Banner } from '@/lib/api/layout'
import {
  DateTimePicker,
  parseLocalDatetime,
  toIsoDatetime,
  toLocalDatetime,
} from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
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

export function BannerFormDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: Props) {
  const { t } = useTranslation('layout', { keyPrefix: 'banner' })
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
    if (!open) {
      form.reset()
      return
    }
    form.reset({
      title: item?.title ?? '',
      subtitle: item?.subtitle ?? '',
      imageUrl: item?.imageUrl ?? '',
      linkType: item?.linkType ?? 'external',
      linkUrl: item?.linkUrl ?? '',
      seriesId: item?.seriesId ?? '',
      sortOrder: item?.sortOrder ?? 0,
      startsAt: item?.startsAt
        ? toLocalDatetime(new Date(item.startsAt))
        : '',
      endsAt: item?.endsAt ? toLocalDatetime(new Date(item.endsAt)) : '',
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
        startsAt: values.startsAt
          ? toIsoDatetime(parseLocalDatetime(values.startsAt))
          : undefined,
        endsAt: values.endsAt
          ? toIsoDatetime(parseLocalDatetime(values.endsAt))
          : undefined,
      }
      if (isEdit) return layoutApi.updateBanner(item!.id, payload)
      return layoutApi.createBanner(payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? t('updated') : t('created'))
      onSuccess()
      onOpenChange(false)
      form.reset()
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const linkType = form.watch('linkType')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl md:max-w-2xl'>
        <SheetHeader className='shrink-0 border-b px-6 py-5 text-start'>
          <span className='mb-2 inline-flex w-fit rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase'>
            {isEdit ? t('editEyebrow') : t('createEyebrow')}
          </span>
          <SheetTitle className='text-2xl font-semibold tracking-tight'>
            {isEdit ? t('edit') : t('add')}
          </SheetTitle>
          <SheetDescription className='max-w-md leading-relaxed'>
            {isEdit ? t('editDescription') : t('createDescription')}
          </SheetDescription>
        </SheetHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-6'>
          <Form {...form}>
            <form
              id='banner-form'
              className='grid gap-8 py-6 pb-8'
              onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            >
              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('sections.content')}</h3>
                <FormField
                  control={form.control}
                  name='title'
                  rules={{ required: true }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.title')}</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='subtitle'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.subtitle')}</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='imageUrl'
                  rules={{ required: true }}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <SeriesImageUploadField
                          label={t('fields.image')}
                          description={t('fields.imageDesc')}
                          value={field.value}
                          onChange={field.onChange}
                          aspect='banner'
                          required
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('sections.link')}</h3>
                <FormField
                  control={form.control}
                  name='linkType'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.linkType')}</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value='external'>
                            {t('linkTypes.external')}
                          </SelectItem>
                          <SelectItem value='series'>
                            {t('linkTypes.series')}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {linkType === 'external' ? (
                  <FormField
                    control={form.control}
                    name='linkUrl'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fields.linkUrl')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder='https://... hoặc /tim-kiem'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name='seriesId'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fields.seriesId')}</FormLabel>
                        <FormControl>
                          <Input placeholder='UUID series' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>
                  {t('sections.schedule')}
                </h3>
                <FormField
                  control={form.control}
                  name='sortOrder'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('fields.sortOrder')}</FormLabel>
                      <FormControl>
                        <Input
                          type='number'
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='startsAt'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fields.startsAt')}</FormLabel>
                        <FormControl>
                          <DateTimePicker
                            selected={parseLocalDatetime(field.value)}
                            onSelect={(date) =>
                              field.onChange(toLocalDatetime(date))
                            }
                            clearable
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='endsAt'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fields.endsAt')}</FormLabel>
                        <FormControl>
                          <DateTimePicker
                            selected={parseLocalDatetime(field.value)}
                            onSelect={(date) =>
                              field.onChange(toLocalDatetime(date))
                            }
                            clearable
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>
            </form>
          </Form>
        </div>

        <SheetFooter className='shrink-0 flex-row justify-end gap-2 border-t px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button
            type='submit'
            form='banner-form'
            className='group px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
            disabled={mutation.isPending || !form.watch('imageUrl')}
          >
            {mutation.isPending ? t('saving') : tc('save')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
