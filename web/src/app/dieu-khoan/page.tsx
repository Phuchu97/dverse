import type { Metadata } from 'next'
import { InfoPageLoader } from '@/components/layout/info-page-loader'

export const metadata: Metadata = { title: 'Điều khoản sử dụng' }

export default function TermsPage() {
  return <InfoPageLoader slug="dieu-khoan" fallbackTitle="Điều khoản sử dụng" />
}
