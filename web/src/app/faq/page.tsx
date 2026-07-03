import { PageTransition } from '@/lib/gsap/PageTransition'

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
    <PageTransition className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Câu hỏi thường gặp</h1>
      {faqs.map((item) => (
        <div key={item.q} className="rounded-lg bg-card/78 p-5 ring-1 ring-border/50">
          <h2 className="font-medium">{item.q}</h2>
          <p className="mt-2 text-sm text-muted">{item.a}</p>
        </div>
      ))}
    </PageTransition>
  )
}
