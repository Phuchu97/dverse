import type { Metadata } from 'next'
import { ContactPageContent } from '@/components/layout/contact-page-content'

export const metadata: Metadata = { title: 'Liên hệ hỗ trợ' }

export default function ContactPage() {
  return <ContactPageContent />
}
