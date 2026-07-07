import type { Metadata } from 'next'
import { ChapterReaderView } from '@/components/reader/chapter-reader-view'

type Props = {
  params: Promise<{ id: string }>
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  try {
    const res = await fetch(`${API_URL}/app/chapters/${id}`, {
      next: { revalidate: 300 },
    })
    if (res.ok) {
      const chapter: {
        seriesTitle?: string
        chapterNumber?: number
        titleVn?: string
      } = await res.json()
      const parts = [
        chapter.chapterNumber != null ? `Chương ${chapter.chapterNumber}` : null,
        chapter.titleVn,
        chapter.seriesTitle,
      ].filter(Boolean)
      if (parts.length > 0) {
        return { title: parts.join(' — ') }
      }
    }
  } catch {
    // API không phản hồi khi build/SSR — dùng title mặc định
  }
  return { title: 'Đọc chương' }
}

export default async function ChapterPage({ params }: Props) {
  const { id } = await params
  return <ChapterReaderView chapterId={id} />
}
