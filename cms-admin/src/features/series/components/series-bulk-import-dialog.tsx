import { useMutation } from '@tanstack/react-query'
import { UploadIcon } from '@radix-ui/react-icons'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { BezelCard } from '@/components/cms/bezel-card'
import { ChapterUnlockForm, type UnlockDraft } from '@/features/chapters/components/chapter-unlock-form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { bulkImportChapters } from '@/lib/bulk-import-chapters'
import {
  SERIES_BULK_IMPORT_ACCEPT,
  parseSeriesBulkDocument,
  type ParsedChapterDraft,
} from '@/lib/parse-document-chapters'
import { cn } from '@/lib/utils'

type Step = 'upload' | 'review' | 'importing' | 'done'

type Props = {
  seriesId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete?: () => void
}

const defaultUnlock: UnlockDraft = {
  unlockType: 'free',
  coinPrice: '',
  wffDays: '',
  previewPages: '',
  previewPercent: '10',
  specialTag: '',
}

function ProgressRing({ percent }: { percent: number }) {
  const radius = 36
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percent / 100) * circumference

  return (
    <div className='relative mx-auto h-24 w-24'>
      <svg className='h-24 w-24 -rotate-90' viewBox='0 0 96 96'>
        <circle
          cx='48'
          cy='48'
          r={radius}
          fill='none'
          stroke='currentColor'
          strokeWidth='6'
          className='text-foreground/10'
        />
        <circle
          cx='48'
          cy='48'
          r={radius}
          fill='none'
          stroke='currentColor'
          strokeWidth='6'
          strokeLinecap='round'
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className='text-foreground transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]'
        />
      </svg>
      <span className='absolute inset-0 flex items-center justify-center font-mono text-sm font-semibold tabular-nums'>
        {Math.round(percent)}%
      </span>
    </div>
  )
}

function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div className='space-y-2'>
      <div className='flex items-center justify-between text-xs text-muted-foreground'>
        <span>{label}</span>
        <span className='font-mono tabular-nums'>{Math.round(percent)}%</span>
      </div>
      <div className='h-1.5 overflow-hidden rounded-full bg-foreground/10'>
        <div
          className='h-full rounded-full bg-foreground transition-[width] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]'
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  )
}

export function SeriesBulkImportDialog({
  seriesId,
  open,
  onOpenChange,
  onComplete,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [chapters, setChapters] = useState<ParsedChapterDraft[]>([])
  const [unlock, setUnlock] = useState<UnlockDraft>(defaultUnlock)
  const [parsePercent, setParsePercent] = useState(0)
  const [parseMessage, setParseMessage] = useState('')
  const [importPercent, setImportPercent] = useState(0)
  const [importMessage, setImportMessage] = useState('')
  const [importResult, setImportResult] = useState({ created: 0, failed: 0 })
  const [parsing, setParsing] = useState(false)

  const reset = () => {
    setStep('upload')
    setFileName('')
    setChapters([])
    setUnlock(defaultUnlock)
    setParsePercent(0)
    setParseMessage('')
    setImportPercent(0)
    setImportMessage('')
    setImportResult({ created: 0, failed: 0 })
    setParsing(false)
  }

  const handleOpenChange = (next: boolean) => {
    if (!next && step === 'importing') return
    if (!next) reset()
    onOpenChange(next)
  }

  const handleFile = async (file: File) => {
    setParsing(true)
    setFileName(file.name)
    setParsePercent(0)
    setParseMessage('Starting…')

    try {
      const parsed = await parseSeriesBulkDocument(file, (percent, message) => {
        setParsePercent(percent)
        setParseMessage(message)
      })

      if (!parsed.length) throw new Error('No chapters detected in this file')

      setChapters(parsed)
      setStep('review')
      toast.success(`Found ${parsed.length} chapters`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not parse file')
      setFileName('')
    } finally {
      setParsing(false)
    }
  }

  const importMutation = useMutation({
    mutationFn: async () => {
      setStep('importing')
      setImportPercent(0)
      setImportMessage('Preparing…')

      const result = await bulkImportChapters(
        seriesId,
        chapters,
        unlock,
        (progress) => {
          const phaseOffset =
            progress.phase === 'creating'
              ? 0
              : progress.phase === 'uploading_text'
                ? 33
                : 66
          const slice = 33
          const within = (progress.current / progress.total) * slice
          setImportPercent(phaseOffset + within)
          setImportMessage(
            progress.phase === 'creating'
              ? `Creating chapter ${progress.current} of ${progress.total}`
              : progress.phase === 'uploading_text'
                ? `Saving text ${progress.current} of ${progress.total}`
                : `Submitting for review ${progress.current} of ${progress.total}`
          )
        }
      )

      setImportPercent(100)
      return result
    },
    onSuccess: (result) => {
      setImportResult(result)
      setStep('done')
      onComplete?.()
      if (result.failed === 0) {
        toast.success(`Imported ${result.created} chapters and submitted for review`)
      } else {
        toast.warning(
          `Imported ${result.created} chapters, ${result.failed} failed`
        )
      }
    },
    onError: () => {
      toast.error('Import failed')
      setStep('review')
    },
  })

  const selectedCount = chapters.filter((ch) => ch.selected).length
  const allSelected = chapters.length > 0 && selectedCount === chapters.length

  const toggleAll = (checked: boolean) => {
    setChapters((prev) => prev.map((ch) => ({ ...ch, selected: checked })))
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className='max-h-[min(92dvh,820px)] overflow-hidden rounded-[1.75rem] sm:max-w-2xl'
        showCloseButton={step !== 'importing'}
      >
        <DialogHeader className='text-start'>
          <DialogTitle className='tracking-tight'>Import chapters from file</DialogTitle>
          <DialogDescription className='max-w-prose leading-relaxed'>
            Upload an EPUB or PDF to split into chapters. Unlock and preview settings
            apply to every imported chapter.
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className='space-y-4'>
            <div
              role='button'
              tabIndex={0}
              className={cn(
                'cursor-pointer rounded-2xl border border-dashed border-foreground/15 p-10 text-center',
                'transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
                'hover:bg-foreground/[0.03] active:scale-[0.99]',
                parsing && 'pointer-events-none opacity-60'
              )}
              onClick={() => !parsing && fileRef.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && !parsing && fileRef.current?.click()}
            >
              <UploadIcon className='mx-auto mb-2 h-8 w-8 text-muted-foreground' />
              <p className='text-sm font-medium'>
                {parsing ? 'Parsing document…' : 'Drop EPUB / PDF or click to browse'}
              </p>
              <p className='mt-1 text-xs text-muted-foreground'>
                Chapters are detected from the table of contents or heading patterns
              </p>
            </div>
            <input
              ref={fileRef}
              type='file'
              accept={SERIES_BULK_IMPORT_ACCEPT}
              className='hidden'
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleFile(file)
                e.target.value = ''
              }}
            />
            {parsing && (
              <BezelCard padding='sm' innerClassName='p-4 space-y-4'>
                <ProgressRing percent={parsePercent} />
                <ProgressBar percent={parsePercent} label={parseMessage || fileName} />
              </BezelCard>
            )}
          </div>
        )}

        {step === 'review' && (
          <div className='grid gap-4 md:grid-cols-[1fr_1fr]'>
            <div className='space-y-3 md:col-span-2'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <p className='text-sm text-muted-foreground'>
                  <span className='font-medium text-foreground'>{fileName}</span>
                  {' · '}
                  {selectedCount} of {chapters.length} chapters selected
                </p>
                <label className='flex items-center gap-2 text-xs'>
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(v) => toggleAll(v === true)}
                  />
                  Select all
                </label>
              </div>
              <ScrollArea className='h-44 rounded-xl border border-foreground/10 bg-muted/20'>
                <ul className='divide-y divide-foreground/5'>
                  {chapters.map((ch) => (
                    <li
                      key={ch.index}
                      className='flex items-start gap-3 px-3 py-2.5 text-sm'
                    >
                      <Checkbox
                        checked={ch.selected}
                        onCheckedChange={(v) =>
                          setChapters((prev) =>
                            prev.map((item) =>
                              item.index === ch.index
                                ? { ...item, selected: v === true }
                                : item
                            )
                          )
                        }
                        className='mt-0.5'
                      />
                      <div className='min-w-0 flex-1'>
                        <p className='truncate font-medium'>{ch.title}</p>
                        <p className='font-mono text-xs tabular-nums text-muted-foreground'>
                          {ch.content.length.toLocaleString()} chars
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>

            <div className='md:col-span-2'>
              <ChapterUnlockForm
                draft={unlock}
                contentFormat='light_novel'
                onChange={(patch) => setUnlock((prev) => ({ ...prev, ...patch }))}
              />
            </div>
          </div>
        )}

        {step === 'importing' && (
          <BezelCard padding='sm' innerClassName='space-y-5 p-6 text-center'>
            <ProgressRing percent={importPercent} />
            <ProgressBar percent={importPercent} label={importMessage} />
            <p className='text-sm text-muted-foreground'>
              Do not close this window until import finishes.
            </p>
          </BezelCard>
        )}

        {step === 'done' && (
          <BezelCard padding='sm' innerClassName='space-y-2 p-6 text-center'>
            <p className='text-lg font-semibold tracking-tight'>Import complete</p>
            <p className='font-mono text-sm tabular-nums text-muted-foreground'>
              {importResult.created} created
              {importResult.failed > 0 && ` · ${importResult.failed} failed`}
            </p>
          </BezelCard>
        )}

        <DialogFooter className='gap-2 sm:justify-between'>
          {step === 'review' && (
            <Button
              variant='ghost'
              className='rounded-full'
              onClick={() => {
                reset()
              }}
            >
              Choose another file
            </Button>
          )}
          <div className='flex gap-2 sm:ms-auto'>
            {step === 'review' && (
              <Button
                className='rounded-full transition-[transform] duration-300 active:scale-[0.98]'
                disabled={selectedCount === 0 || importMutation.isPending}
                onClick={() => importMutation.mutate()}
              >
                Import {selectedCount} chapters
              </Button>
            )}
            {step === 'done' && (
              <Button
                className='rounded-full'
                onClick={() => handleOpenChange(false)}
              >
                Close
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
