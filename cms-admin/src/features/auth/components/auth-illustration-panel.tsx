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
        'relative hidden h-full overflow-hidden bg-[#0c1020] lg:block',
        className
      )}
    >
      <div className='absolute inset-0 bg-gradient-to-br from-violet-950/40 via-transparent to-transparent dark:to-background/20' />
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
            'absolute inset-x-8 bottom-10 max-w-md rounded-2xl border border-violet-500/25 p-5 shadow-lg',
            overlayPanel
          )}
        >
          {speech ? (
            <p className='text-sm leading-relaxed text-foreground/90'>
              {speech}
            </p>
          ) : null}
          {signature ? (
            <p className='mt-3 text-xs font-medium text-violet-400'>
              — {signature}
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
