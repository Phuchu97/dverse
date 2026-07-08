import { DownloadIcon } from '@radix-ui/react-icons'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { resolveMediaUrl } from '@/lib/media-url'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  contractUrl?: string
  fileName?: string
}

function isPdf(url: string) {
  return /\.pdf($|\?)/i.test(url)
}

export function CpContractPreviewDialog({
  open,
  onOpenChange,
  contractUrl,
  fileName,
}: Props) {
  const { t } = useTranslation('contentProviders', { keyPrefix: 'contractPreview' })
  const resolvedUrl = resolveMediaUrl(contractUrl)
  const canPreviewPdf = contractUrl ? isPdf(contractUrl) : false

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl'>
        <DialogHeader className='border-b px-6 py-5 text-start'>
          <DialogTitle className='text-lg font-semibold tracking-tight'>
            {t('title')}
          </DialogTitle>
          {fileName && (
            <p className='truncate text-sm text-muted-foreground'>{fileName}</p>
          )}
        </DialogHeader>

        <div className='min-h-0 flex-1 overflow-hidden p-6'>
          {!contractUrl ? (
            <p className='text-sm text-muted-foreground'>{t('noContract')}</p>
          ) : canPreviewPdf ? (
            <iframe
              title={t('title')}
              src={resolvedUrl}
              className='h-[min(65dvh,720px)] w-full rounded-xl border border-foreground/8 bg-muted/20'
            />
          ) : (
            <div className='flex h-[min(40dvh,420px)] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-foreground/10 bg-muted/15 px-6 text-center'>
              <p className='max-w-sm text-sm text-muted-foreground'>{t('docHint')}</p>
              <Button asChild variant='outline' className='rounded-full'>
                <a href={resolvedUrl} target='_blank' rel='noopener noreferrer'>
                  <DownloadIcon className='me-2 h-4 w-4' />
                  {t('download')}
                </a>
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className='border-t px-6 py-4'>
          {contractUrl && (
            <Button asChild variant='outline' className='rounded-full'>
              <a href={resolvedUrl} target='_blank' rel='noopener noreferrer'>
                <DownloadIcon className='me-2 h-4 w-4' />
                {t('download')}
              </a>
            </Button>
          )}
          <Button
            type='button'
            className='rounded-full'
            onClick={() => onOpenChange(false)}
          >
            {t('close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
