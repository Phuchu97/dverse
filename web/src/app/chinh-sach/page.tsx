import { PageTransition } from '@/lib/gsap/PageTransition'

export default function PrivacyPage() {
  return (
    <PageTransition className="prose prose-invert mx-auto max-w-3xl px-4 py-10">
      <h1>Chính sách bảo mật</h1>
      <p className="text-muted">
        DVERSE cam kết bảo vệ thông tin cá nhân của bạn theo quy định pháp luật hiện hành.
      </p>
      <h2>Thu thập thông tin</h2>
      <p className="text-muted">
        Chúng tôi thu thập email/số điện thoại khi đăng ký, lịch sử đọc và tương tác để cải thiện
        trải nghiệm.
      </p>
      <h2>Lưu trữ & bảo mật</h2>
      <p className="text-muted">
        Dữ liệu được mã hóa trong quá trình truyền tải. Mật khẩu được băm một chiều, không lưu
        dạng văn bản thuần.
      </p>
    </PageTransition>
  )
}
