'use client'

import { useEffect } from 'react'
import { CONTENT_SHELL } from '@/lib/layout'
import { ErrorState } from '@/components/ui/error-state'
import { cn } from '@/lib/utils'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className={cn(CONTENT_SHELL, 'flex flex-1 items-center py-16')}>
      <ErrorState
        title="Đã xảy ra lỗi"
        description="Trang gặp sự cố khi hiển thị. Thử tải lại — nếu vẫn lỗi, quay lại sau ít phút."
        onRetry={reset}
        className="w-full"
      />
    </div>
  )
}
