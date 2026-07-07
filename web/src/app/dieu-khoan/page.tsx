import type { Metadata } from 'next'
import { EditorialPage } from '@/components/layout/editorial-page'

export const metadata: Metadata = { title: 'Điều khoản sử dụng' }

export default function TermsPage() {
  return (
    <EditorialPage
      eyebrow="Pháp lý"
      title="Điều khoản sử dụng"
      intro="Bằng việc sử dụng DVERSE, bạn đồng ý tuân thủ các điều khoản dưới đây. Nội dung trên nền tảng thuộc quyền sở hữu của các đối tác cung cấp nội dung (CP) và DVERSE."
      sections={[
        {
          heading: 'Quyền sử dụng',
          body: 'Bạn được phép đọc nội dung cho mục đích cá nhân, phi thương mại. Không sao chép, phân phối hoặc tái xuất bản nội dung khi chưa có sự cho phép.',
        },
        {
          heading: 'Tài khoản',
          body: 'Bạn chịu trách nhiệm bảo mật thông tin đăng nhập. DVERSE có quyền khóa tài khoản vi phạm điều khoản hoặc hành vi lạm dụng.',
        },
      ]}
    />
  )
}
