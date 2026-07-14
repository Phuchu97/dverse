import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  metadataApi,
  metadataIdParam,
  type MetadataItem,
  type MetadataType,
} from '@/lib/api/metadata'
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
import { Textarea } from '@/components/ui/textarea'

type TabConfig = {
  type: MetadataType
  labelKey: string
  creatable: boolean
  codeKeyed?: boolean
}

type FormValues = {
  name: string
  description: string
  sortOrder: number
  minAge: string
}

type MetadataFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  tab: TabConfig
  item: MetadataItem | null
  onSuccess: () => void
}

export function MetadataFormDialog({
  open,
  onOpenChange,
  tab,
  item,
  onSuccess,
}: MetadataFormDialogProps) {
  const { t } = useTranslation('metadata')
  const { t: tc } = useTranslation('common')
  const isEdit = !!item

  const form = useForm<FormValues>({
    defaultValues: {
      name: '',
      description: '',
      sortOrder: 0,
      minAge: '',
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      name: item?.name ?? '',
      description: item?.description ?? '',
      sortOrder: item?.sortOrder ?? 0,
      minAge: item?.minAge != null ? String(item.minAge) : '',
    })
  }, [open, item, form])

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      if (tab.type === 'content-formats') {
        return metadataApi.update(metadataIdParam(tab.type, item!), {
          name: values.name.trim(),
          sortOrder: Number(values.sortOrder) || 0,
        })
      }
      if (tab.type === 'age-ratings') {
        return metadataApi.update(metadataIdParam(tab.type, item!), {
          name: values.name.trim(),
          description: values.description.trim(),
          sortOrder: Number(values.sortOrder) || 0,
          minAge: values.minAge === '' ? null : Number(values.minAge),
        })
      }
      if (isEdit && item) {
        return metadataApi.update(tab.type, metadataIdParam(tab.type, item), {
          name: values.name.trim(),
        })
      }
      return metadataApi.create(tab.type, { name: values.name.trim() })
    },
    onSuccess: () => {
      onSuccess()
      onOpenChange(false)
      toast.success(isEdit ? t('updated') : t('created'))
    },
    onError: () => toast.error(tc('errorGeneric')),
  })

  const showDescription = tab.type === 'age-ratings'
  const showSortOrder = tab.codeKeyed
  const showMinAge = tab.type === 'age-ratings'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('editEntry') : t('addEntry')} — {t(tab.labelKey)}
          </DialogTitle>
        </DialogHeader>
        <form
          className='space-y-4'
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <div className='grid gap-2'>
            <Label htmlFor='metadata-name'>{t('fields.name')}</Label>
            <Input
              id='metadata-name'
              {...form.register('name', { required: true })}
            />
          </div>
          {showDescription && (
            <div className='grid gap-2'>
              <Label htmlFor='metadata-description'>
                {t('fields.description')}
              </Label>
              <Textarea
                id='metadata-description'
                rows={3}
                {...form.register('description')}
              />
            </div>
          )}
          {showMinAge && (
            <div className='grid gap-2'>
              <Label htmlFor='metadata-min-age'>{t('fields.minAge')}</Label>
              <Input
                id='metadata-min-age'
                type='number'
                min={0}
                {...form.register('minAge')}
              />
            </div>
          )}
          {showSortOrder && (
            <div className='grid gap-2'>
              <Label htmlFor='metadata-sort-order'>
                {t('fields.sortOrder')}
              </Label>
              <Input
                id='metadata-sort-order'
                type='number'
                {...form.register('sortOrder', { valueAsNumber: true })}
              />
            </div>
          )}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
            >
              {tc('cancel')}
            </Button>
            <Button type='submit' disabled={mutation.isPending}>
              {isEdit ? tc('save') : tc('create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
