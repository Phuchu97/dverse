import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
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
import { contentProvidersApi, type ContentProvider } from '@/lib/api'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  cp?: ContentProvider | null
  onSaved: () => void
}

export function CPFormDialog({ open, onOpenChange, cp, onSaved }: Props) {
  const { t } = useTranslation('contentProviders')
  const { t: tc } = useTranslation('common')
  const [name, setName] = useState(cp?.name ?? '')
  const [contactEmail, setContactEmail] = useState(cp?.contactEmail ?? '')
  const [contactPhone, setContactPhone] = useState(cp?.contactPhone ?? '')
  const [status, setStatus] = useState(cp?.status ?? 'active')
  const [logoUrl, setLogoUrl] = useState(cp?.logoUrl ?? '')
  const [revenueShare, setRevenueShare] = useState(
    cp?.revenueSharePercent?.toString() ?? ''
  )
  const [tags, setTags] = useState(cp?.specialtyTags?.join(', ') ?? '')

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name,
        contactEmail,
        contactPhone,
        status,
        logoUrl,
        revenueSharePercent: revenueShare ? parseFloat(revenueShare) : undefined,
        specialtyTags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }
      if (cp) return contentProvidersApi.update(cp.id, payload)
      return contentProvidersApi.create(payload)
    },
    onSuccess: () => {
      toast.success(cp ? t('dialog.updated') : t('dialog.created'))
      onSaved()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('saveFailed')),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg'>
        <DialogHeader>
          <DialogTitle>{cp ? t('dialog.editTitle') : t('dialog.createTitle')}</DialogTitle>
        </DialogHeader>
        <div className='grid gap-4 py-2'>
          <div className='grid gap-2'>
            <Label>{tc('name')}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('dialog.contactEmail')}</Label>
            <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('dialog.contactPhone')}</Label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('dialog.logoUrl')}</Label>
            <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('dialog.revenueShare')}</Label>
            <Input type='number' value={revenueShare} onChange={(e) => setRevenueShare(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{t('dialog.specialtyTags')}</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>{tc('status')}</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value='active'>Active</SelectItem>
                <SelectItem value='inactive'>Inactive</SelectItem>
                <SelectItem value='suspended'>Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>{tc('cancel')}</Button>
          <Button onClick={() => saveMutation.mutate()} disabled={!name || saveMutation.isPending}>
            {tc('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
