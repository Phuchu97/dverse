import Image from 'next/image'
import { cn } from '@/lib/utils'

export const DVERSE_LOGO_SRC = '/images/logo-dverse.png'
export const DVERSE_LOGO_MARK_SRC = '/images/logo-dverse.png'

type DverseLogoProps = {
  className?: string
  size?: number
  markOnly?: boolean
  priority?: boolean
}

export function DverseLogo({ className, size = 40, priority }: DverseLogoProps) {
  return (
    <Image
      src={DVERSE_LOGO_SRC}
      alt="DVERSE"
      width={size}
      height={size}
      priority={priority}
      className={cn('shrink-0 rounded-lg', className)}
    />
  )
}
