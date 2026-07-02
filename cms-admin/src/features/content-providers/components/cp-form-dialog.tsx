import { useState } from 'react'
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
      toast.success(cp ? 'CP updated' : 'CP created')
      onSaved()
      onOpenChange(false)
    },
    onError: () => toast.error('Save failed'),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-lg'>
        <DialogHeader>
          <DialogTitle>{cp ? 'Edit Content Provider' : 'New Content Provider'}</DialogTitle>
        </DialogHeader>
        <div className='grid gap-4 py-2'>
          <div className='grid gap-2'>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Contact Email</Label>
            <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Contact Phone</Label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Logo URL</Label>
            <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Revenue Share %</Label>
            <Input type='number' value={revenueShare} onChange={(e) => setRevenueShare(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Specialty Tags (comma-separated)</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div className='grid gap-2'>
            <Label>Status</Label>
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
          <Button variant='outline' onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate()} disabled={!name || saveMutation.isPending}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
