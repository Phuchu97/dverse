'use client'

import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { cn } from '@/lib/utils'

/** Liên kết dịch vụ (mạng xã hội, app…) cấu hình từ CMS — hiển thị ở footer. */
export function ServiceLinksRow({ className }: { className?: string }) {
  const { data: links } = useQuery({
    queryKey: ['service-links'],
    queryFn: () => appApi.listServiceLinks(),
    staleTime: 5 * 60_000,
  })

  if (!links || links.length === 0) return null

  return (
    <nav
      aria-label="Liên kết dịch vụ"
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      {links.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.04] px-3 py-1.5 text-xs font-medium text-muted ring-1 ring-border/50 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-foreground/[0.07] hover:text-foreground hover:ring-border active:scale-[0.98]"
        >
          {link.label}
          <ExternalLink className="h-3 w-3 opacity-60" strokeWidth={1.5} />
        </a>
      ))}
    </nav>
  )
}
