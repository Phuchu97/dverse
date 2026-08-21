'use client'

import Image from 'next/image'
import { cn } from '@/lib/utils'

export type RankMedal = 1 | 2 | 3

const FRAME_SRC: Record<RankMedal, string> = {
  1: '/ranks/frame-1.png',
  2: '/ranks/frame-2.png',
  3: '/ranks/frame-3.png',
}

const FRAME_ALT: Record<RankMedal, string> = {
  1: 'Hạng 1 — Hoàng kim',
  2: 'Hạng 2 — Băng tinh',
  3: 'Hạng 3 — Đồng hoa',
}

type RankMedalFrameProps = {
  rank: RankMedal
  /** Tailwind size classes — mặc định podium lớn */
  className?: string
  priority?: boolean
}

/** Khung avatar trang trí cho số hạng 1 / 2 / 3 (asset thiết kế). */
export function RankMedalFrame({ rank, className, priority }: RankMedalFrameProps) {
  return (
    <span
      className={cn(
        'relative inline-block shrink-0 drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)]',
        className
      )}
      aria-label={FRAME_ALT[rank]}
    >
      <Image
        src={FRAME_SRC[rank]}
        alt=""
        width={160}
        height={160}
        priority={priority}
        className="h-full w-full object-contain"
        sizes="(max-width: 640px) 72px, 96px"
      />
    </span>
  )
}
