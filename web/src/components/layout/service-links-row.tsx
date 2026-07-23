'use client'

import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { appApi } from '@/lib/api/app'

/** Liên kết dịch vụ (mạng xã hội, app…) cấu hình từ CMS — hiển thị ở footer. */
export function ServiceLinksRow() {
  const { data: links } = useQuery({
    queryKey: ['service-links'],
    queryFn: () => appApi.listServiceLinks(),
    staleTime: 5 * 60_000,
  })

  if (!links || links.length === 0) return null

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
      {links.map((link) => (
        <a
          key={link.id}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 transition-colors duration-300 hover:text-foreground"
        >
          {link.label}
          <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
        </a>
      ))}
    </div>
  )
}
