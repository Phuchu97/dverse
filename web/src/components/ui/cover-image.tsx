'use client'

import { useState } from 'react'
import Image, { type ImageProps } from 'next/image'
import { ImageOff } from 'lucide-react'
import { resolveMediaUrl } from '@/lib/api/client'
import { cn } from '@/lib/utils'

type CoverImageProps = Omit<ImageProps, 'src' | 'onError' | 'onLoad'> & {
  src: string | undefined | null
  /** Class cho khối fallback khi ảnh hỏng */
  fallbackClassName?: string
}

/**
 * Ảnh bìa có shimmer khi load và fallback khi lỗi —
 * dùng thay <Image src={resolveMediaUrl(...)}> trực tiếp.
 */
export function CoverImage({
  src,
  alt,
  className,
  fallbackClassName,
  ...rest
}: CoverImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex h-full w-full items-center justify-center bg-foreground/[0.04]',
          fallbackClassName
        )}
      >
        <ImageOff className="h-6 w-6 text-muted/60" strokeWidth={1.5} aria-hidden />
      </div>
    )
  }

  return (
    <>
      {!loaded && <div aria-hidden className="skeleton pointer-events-none absolute inset-0" />}
      <Image
        src={resolveMediaUrl(src)}
        alt={alt}
        className={cn(
          className,
          'transition-opacity duration-500',
          loaded ? 'opacity-100' : 'opacity-0'
        )}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        {...rest}
      />
    </>
  )
}
