import type { Metadata } from 'next'
import { ChapterReaderView } from '@/components/reader/chapter-reader-view'

type Props = {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: `Đọc chương` }
}

export default async function ChapterPage({ params }: Props) {
  const { id } = await params
  return <ChapterReaderView chapterId={id} />
}
