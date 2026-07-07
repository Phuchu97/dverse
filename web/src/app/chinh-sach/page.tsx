import type { Metadata } from 'next'
import { EditorialPage } from '@/components/layout/editorial-page'

export const metadata: Metadata = { title: 'Chính sách bảo mật' }

export default function PrivacyPage() {
  return (
    <EditorialPage
      eyebrow="Pháp lý"
      title="Chính sách bảo mật"
      intro="DVERSE cam kết bảo vệ thông tin cá nhân của bạn theo quy định pháp luật hiện hành."
      sections={[
        {
          heading: 'Thu thập thông tin',
          body: 'Chúng tôi thu thập email/số điện thoại khi đăng ký, lịch sử đọc và tương tác để cải thiện trải nghiệm.',
        },
        {
          heading: 'Lưu trữ & bảo mật',
          body: 'Dữ liệu được mã hóa trong quá trình truyền tải. Mật khẩu được băm một chiều, không lưu dạng văn bản thuần.',
        },
      ]}
    />
  )
}
