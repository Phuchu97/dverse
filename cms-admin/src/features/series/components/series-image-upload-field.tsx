import { ImageIcon, UploadIcon } from '@radix-ui/react-icons'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  aspect?: 'portrait' | 'banner' | 'square'
  required?: boolean
  embedded?: boolean
  disabled?: boolean
  compact?: boolean
  /** Stretch portrait preview to the container width (sidebar layouts). */
  fill?: boolean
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
  disabled = false,
  compact = false,
  fill = false,
}: Props) {
  const { t } = useTranslation('series', { keyPrefix: 'imageUpload' })
  const [uploading, setUploading] = useState(false)
  const inputId = `upload-${aspect}-${label.toLowerCase().replace(/\s+/g, '-')}`

  const previewClass =
    aspect === 'banner'
      ? 'aspect-[16/9] w-full'
      : aspect === 'square'
        ? 'aspect-square w-[8rem] sm:w-[9rem]'
        : fill
          ? 'aspect-[2/3] w-full'
          : compact
            ? 'aspect-[2/3] w-[10.5rem]'
            : 'aspect-[2/3] w-[12rem] sm:w-[14rem]'

  const handleFile = async (file: File) => {
    setUploading(true)
    try {
      const res = await uploadsApi.upload(file)
      onChange(res.data.url)
    } catch {
      toast.error(t('uploadFailed', { label: label.toLowerCase() }))
    } finally {
      setUploading(false)
    }
  }

  const canPick = !disabled && !uploading

  const openFilePicker = () => {
    if (canPick) document.getElementById(inputId)?.click()
  }

  const preview = (
    <button
      type='button'
      disabled={!canPick}
      onClick={openFilePicker}
      className={cn(
        previewClass,
        'overflow-hidden rounded-xl border-0 bg-transparent p-0 transition-opacity',
        canPick
          ? 'cursor-pointer hover:opacity-90'
          : 'cursor-not-allowed opacity-70'
      )}
    >
      {value ? (
        <img
          src={resolveMediaUrl(value)}
          alt={label}
          className='h-full w-full object-cover'
        />
      ) : (
        <div className='flex h-full w-full items-center justify-center bg-muted/40'>
          <ImageIcon className='h-8 w-8 text-muted-foreground/50' />
        </div>
      )}
    </button>
  )

  const uploadControl = (
    <>
      {preview}
      <input
        id={inputId}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        className='sr-only'
        disabled={uploading || disabled}
        onChange={(e) => {
          if (disabled) return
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
        disabled={uploading || disabled}
        onClick={openFilePicker}
      >
        <UploadIcon className='me-2 h-3.5 w-3.5' />
        {uploading ? t('uploading') : value ? t('replace') : t('upload')}
      </Button>
    </>
  )

  return (
    <div className={cn('grid', compact ? 'gap-1.5' : 'gap-2')}>
      <div>
        <p className={cn('font-medium', compact ? 'text-sm' : 'text-sm')}>
          {label}
          {required && <RequiredMark />}
        </p>
        <p
          className={cn(
            'text-muted-foreground',
            compact ? 'text-[11px] leading-snug' : 'text-xs'
          )}
        >
          {description}
        </p>
      </div>
      {embedded ? (
        <div
          className={cn(
            'flex flex-col',
            fill ? 'w-full gap-2' : compact ? 'w-fit gap-2' : 'gap-3',
            (aspect === 'portrait' || aspect === 'square') && !fill ? 'w-fit' : 'w-full'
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
