import type { Metadata } from 'next'
import { InfoPageLoader } from '@/components/layout/info-page-loader'

export const metadata: Metadata = { title: 'Chính sách bảo mật' }

export default function PrivacyPage() {
  return <InfoPageLoader slug="chinh-sach" fallbackTitle="Chính sách bảo mật" />
}
