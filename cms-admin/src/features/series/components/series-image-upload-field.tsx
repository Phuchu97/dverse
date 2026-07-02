import { ImageIcon, UploadIcon } from '@radix-ui/react-icons'
import { useState } from 'react'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
import { Button } from '@/components/ui/button'
import { uploadsApi } from '@/lib/api/uploads'
import { resolveMediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  description: string
  value: string
  onChange: (url: string) => void
  aspect?: 'portrait' | 'banner'
  required?: boolean
  embedded?: boolean
}

function RequiredMark() {
  return (
    <span className='ms-0.5 text-destructive' aria-hidden='true'>
      *
    </span>
  )
}

export function SeriesImageUploadField({
  label,
  description,
  value,
  onChange,
  aspect = 'portrait',
  required = false,
  embedded = false,
}: Props) {
  const [uploading, setUploading] = useState(false)
  const inputId = `upload-${aspect}-${label.toLowerCase().replace(/\s+/g, '-')}`

  const previewClass =
    aspect === 'banner'
      ? 'aspect-[16/9] w-full'
      : 'aspect-[2/3] w-[12rem] sm:w-[14rem]'

  const handleFile = async (file: File) => {
    setUploading(true)
    try {
      const res = await uploadsApi.upload(file)
      onChange(res.data.url)
    } catch {
      toast.error(`Could not upload ${label.toLowerCase()}`)
    } finally {
      setUploading(false)
    }
  }

  const preview = value ? (
    <img
      src={resolveMediaUrl(value)}
      alt={label}
      className={`${previewClass} rounded-xl object-cover`}
    />
  ) : (
    <div
      className={`flex ${previewClass} items-center justify-center rounded-xl bg-muted/40`}
    >
      <ImageIcon className='h-8 w-8 text-muted-foreground/50' />
    </div>
  )

  const uploadControl = (
    <>
      {preview}
      <input
        id={inputId}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        className='sr-only'
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
          e.target.value = ''
        }}
      />
      <Button
        type='button'
        variant='outline'
        size='sm'
        className='w-full rounded-full transition-[transform,background-color] duration-300 active:scale-[0.98]'
        disabled={uploading}
        onClick={() => document.getElementById(inputId)?.click()}
      >
        <UploadIcon className='me-2 h-3.5 w-3.5' />
        {uploading ? 'Uploading...' : value ? 'Replace image' : 'Upload image'}
      </Button>
    </>
  )

  return (
    <div className='grid gap-2'>
      <div>
        <p className='text-sm font-medium'>
          {label}
          {required && <RequiredMark />}
        </p>
        <p className='text-xs text-muted-foreground'>{description}</p>
      </div>
      {embedded ? (
        <div
          className={cn(
            'flex flex-col gap-3',
            aspect === 'portrait' ? 'w-fit' : 'w-full'
          )}
        >
          {uploadControl}
        </div>
      ) : (
        <BezelCard
          padding='sm'
          className={aspect === 'portrait' ? 'w-fit' : undefined}
          innerClassName='flex flex-col gap-3'
        >
          {uploadControl}
        </BezelCard>
      )}
    </div>
  )
}
