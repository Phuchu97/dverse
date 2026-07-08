import type { Metadata } from 'next'
import { FaqPageContent } from '@/components/layout/faq-page-content'

export const metadata: Metadata = { title: 'Câu hỏi thường gặp' }

export default function FaqPage() {
  return <FaqPageContent />
}
