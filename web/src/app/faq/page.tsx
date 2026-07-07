import type { Metadata } from 'next'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { READER_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Câu hỏi thường gặp' }

const faqs = [
  {
    q: 'DVERSE có miễn phí không?',
    a: 'Phần lớn nội dung miễn phí. Một số chương có thể yêu cầu mở khóa bằng xu hoặc chờ miễn phí.',
  },
  {
    q: 'Tôi có thể đọc khi chưa đăng nhập không?',
    a: 'Có. Bạn có thể duyệt và đọc nội dung miễn phí với tài khoản khách. Đăng nhập để lưu tiến độ và yêu thích.',
  },
  {
    q: 'Làm sao báo cáo nội dung vi phạm?',
    a: 'Dùng nút báo cáo trên trang truyện hoặc trong reader. Đội ngũ sẽ xử lý trong 24–48 giờ.',
  },
]

export default function FaqPage() {
  return (
    <PageTransition className={cn(READER_SHELL, 'py-12')}>
      <header className="border-b border-border/50 pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">Hỗ trợ</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
          Câu hỏi thường gặp
        </h1>
      </header>

      <dl className="mt-10 divide-y divide-border/50">
        {faqs.map((item) => (
          <div key={item.q} className="py-6 first:pt-0">
            <dt className="text-base font-semibold tracking-tight">{item.q}</dt>
            <dd className="mt-2 max-w-[65ch] text-[0.9375rem] leading-relaxed text-muted">
              {item.a}
            </dd>
          </div>
        ))}
      </dl>
    </PageTransition>
  )
}
