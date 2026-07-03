'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

type EndChapterCtaProps = {
  nextId?: string
  nextTitle?: string
  nextNumber?: number
}

export function EndChapterCta({ nextId, nextTitle, nextNumber }: EndChapterCtaProps) {
  if (!nextId) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <p className="text-muted">Bạn đã đọc hết chương cuối!</p>
        <Link href="/thu-vien" className="mt-3 inline-block text-sm text-accent hover:underline">
          Xem thư viện →
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <Link
        href={`/chuong/${nextId}`}
        className="flex items-center justify-between rounded-xl border border-border bg-card/78 p-4 transition-colors hover:border-accent/40"
      >
        <div>
          <p className="text-xs text-muted">Chương tiếp theo</p>
          <p className="font-medium">
            Ch.{nextNumber}
            {nextTitle ? ` · ${nextTitle}` : ''}
          </p>
        </div>
        <ArrowRight className="h-5 w-5 text-accent" />
      </Link>
    </div>
  )
}
