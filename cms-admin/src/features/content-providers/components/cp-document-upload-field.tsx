import { useState } from 'react'
import { FileTextIcon, UploadIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { uploadsApi } from '@/lib/api/uploads'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { BezelCard } from '@/components/cms/bezel-card'

type Props = {
  label: string
  description: string
  value: string
  fileName?: string
  onChange: (url: string, fileName?: string) => void
  disabled?: boolean
}

const ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export function CpDocumentUploadField({
  label,
  description,
  value,
  fileName,
  onChange,
  disabled = false,
}: Props) {
  const { t } = useTranslation('contentProviders', {
    keyPrefix: 'documentUpload',
  })
  const [uploading, setUploading] = useState(false)
  const [localName, setLocalName] = useState(fileName ?? '')
  const inputId = 'cp-document-upload'

  const handleFile = async (file: File) => {
    setUploading(true)
    try {
      const res = await uploadsApi.upload(file)
      setLocalName(res.data.fileName || file.name)
      onChange(res.data.url, res.data.fileName || file.name)
    } catch {
      toast.error(t('uploadFailed'))
    } finally {
      setUploading(false)
    }
  }

  const canPick = !disabled && !uploading
  const displayName = localName || fileName

  const openFilePicker = () => {
    if (canPick) document.getElementById(inputId)?.click()
  }

  return (
    <div className='grid gap-2'>
      <div>
        <p className='text-sm font-medium'>{label}</p>
        <p className='text-xs text-muted-foreground'>{description}</p>
      </div>
      <BezelCard
        padding='sm'
        className='w-fit'
        innerClassName='flex w-fit flex-col gap-3'
      >
        <button
          type='button'
          disabled={!canPick}
          onClick={openFilePicker}
          className={cn(
            'flex min-h-[5.5rem] w-[16rem] items-center gap-3 rounded-xl border border-dashed border-foreground/10 bg-muted/20 px-4 py-3 text-start transition-[opacity,background-color] duration-300',
            canPick
              ? 'cursor-pointer hover:bg-muted/30 hover:opacity-95'
              : 'cursor-not-allowed opacity-70',
            value && 'border-solid border-foreground/8 bg-muted/10'
          )}
        >
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.04]'>
            <FileTextIcon className='h-5 w-5 text-muted-foreground' />
          </div>
          <div className='min-w-0 flex-1'>
            {value ? (
              <>
                <p className='truncate text-sm font-medium'>
                  {displayName || t('uploadedFile')}
                </p>
                <p className='text-xs text-muted-foreground'>{t('ready')}</p>
              </>
            ) : (
              <p className='text-sm text-muted-foreground'>{t('empty')}</p>
            )}
          </div>
        </button>
        <input
          id={inputId}
          type='file'
          accept={ACCEPT}
          className='sr-only'
          disabled={uploading || disabled}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ''
          }}
        />
        <div className='flex w-[16rem] flex-col gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='w-full transition-[transform,background-color] duration-300 active:scale-[0.98]'
            disabled={uploading || disabled}
            onClick={openFilePicker}
          >
            <UploadIcon className='me-2 h-3.5 w-3.5' />
            {uploading ? t('uploading') : value ? t('replace') : t('upload')}
          </Button>
          {value && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='w-full text-muted-foreground'
              disabled={uploading || disabled}
              onClick={() => {
                setLocalName('')
                onChange('', undefined)
              }}
            >
              {t('remove')}
            </Button>
          )}
        </div>
      </BezelCard>
    </div>
  )
}
