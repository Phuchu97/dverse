import { cn } from '@/lib/utils'

export const DVERSE_LOGO_SRC = '/images/logo-dverse.jpeg'

type LogoProps = React.ImgHTMLAttributes<HTMLImageElement>

export function Logo({ className, alt = 'DVERSE', ...props }: LogoProps) {
  return (
    <img
      src={DVERSE_LOGO_SRC}
      alt={alt}
      className={cn('size-8 shrink-0 rounded-lg object-cover', className)}
      {...props}
    />
  )
}
