import { illustrationSrc } from '@/lib/illustrations'
import { overlayPanel } from '@/lib/overlays'
import { cn } from '@/lib/utils'

type AuthIllustrationPanelProps = {
  speech?: string
  signature?: string
  className?: string
}

export function AuthIllustrationPanel({
  speech = 'Quản lý series, chapter và publish workflow.',
  signature = 'DVERSE CMS',
  className,
}: AuthIllustrationPanelProps) {
  return (
    <div
      className={cn(
        'relative hidden h-full overflow-hidden bg-[#10161a] lg:block',
        className
      )}
    >
      <div className='absolute inset-0 bg-gradient-to-br from-[#0c2b30]/50 via-transparent to-transparent dark:to-background/20' />
      <img
        src={illustrationSrc('login')}
        alt=''
        className='absolute inset-0 h-full w-full object-cover object-center select-none'
        width={1200}
        height={1600}
      />
      {(speech || signature) && (
        <div
          className={cn(
            'absolute inset-x-8 bottom-10 max-w-md rounded-2xl border border-white/15 p-5 shadow-lg',
            overlayPanel
          )}
        >
          {speech ? (
            <p className='text-sm leading-relaxed text-foreground/90'>
              {speech}
            </p>
          ) : null}
          {signature ? (
            <p className='mt-3 text-xs font-medium text-[#52b8c4]'>
              — {signature}
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
