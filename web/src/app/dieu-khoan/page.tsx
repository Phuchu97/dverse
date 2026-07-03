import { PageTransition } from '@/lib/gsap/PageTransition'

export default function TermsPage() {
  return (
    <PageTransition className="prose prose-invert mx-auto max-w-3xl px-4 py-10">
      <h1>Điều khoản sử dụng</h1>
      <p className="text-muted">
        Bằng việc sử dụng DVERSE, bạn đồng ý tuân thủ các điều khoản dưới đây. Nội dung trên nền
        tảng thuộc quyền sở hữu của các đối tác cung cấp nội dung (CP) và DVERSE.
      </p>
      <h2>1. Quyền sử dụng</h2>
      <p className="text-muted">
        Bạn được phép đọc nội dung cho mục đích cá nhân, phi thương mại. Không sao chép, phân phối
        hoặc tái xuất bản nội dung khi chưa có sự cho phép.
      </p>
      <h2>2. Tài khoản</h2>
      <p className="text-muted">
        Bạn chịu trách nhiệm bảo mật thông tin đăng nhập. DVERSE có quyền khóa tài khoản vi phạm
        điều khoản hoặc hành vi lạm dụng.
      </p>
    </PageTransition>
  )
}
