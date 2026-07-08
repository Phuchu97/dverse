-- Layout management: banners, info pages, FAQ, contact

CREATE TABLE banners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(500),
    image_url VARCHAR(500) NOT NULL,
    link_type VARCHAR(20) NOT NULL DEFAULT 'external',
    link_url VARCHAR(500),
    series_id UUID REFERENCES series(id) ON DELETE SET NULL,
    position VARCHAR(50) NOT NULL DEFAULT 'home_hero',
    platform VARCHAR(20) NOT NULL DEFAULT 'web',
    sort_order INT NOT NULL DEFAULT 0,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_banners_position_visible ON banners(position, is_visible, sort_order);

CREATE TABLE info_pages (
    slug VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    eyebrow VARCHAR(100),
    intro TEXT,
    sections JSONB NOT NULL DEFAULT '[]',
    is_visible BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE faq_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question VARCHAR(500) NOT NULL,
    answer TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE contact_settings (
    id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000016',
    support_email VARCHAR(255),
    hotline VARCHAR(50),
    address TEXT,
    form_enabled BOOLEAN NOT NULL DEFAULT true,
    form_intro TEXT,
    form_success_message TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_contact_messages_status ON contact_messages(status, created_at DESC);

-- Seed info pages (migrate current static copy)
INSERT INTO info_pages (slug, title, eyebrow, intro, sections) VALUES
(
  'chinh-sach',
  'Chính sách bảo mật',
  'Pháp lý',
  'DVERSE cam kết bảo vệ thông tin cá nhân của bạn theo quy định pháp luật hiện hành.',
  '[
    {"heading": "Thu thập thông tin", "body": "Chúng tôi thu thập email/số điện thoại khi đăng ký, lịch sử đọc và tương tác để cải thiện trải nghiệm."},
    {"heading": "Lưu trữ & bảo mật", "body": "Dữ liệu được mã hóa trong quá trình truyền tải. Mật khẩu được băm một chiều, không lưu dạng văn bản thuần."}
  ]'::jsonb
),
(
  'dieu-khoan',
  'Điều khoản sử dụng',
  'Pháp lý',
  'Bằng việc sử dụng DVERSE, bạn đồng ý tuân thủ các điều khoản dưới đây. Nội dung trên nền tảng thuộc quyền sở hữu của các đối tác cung cấp nội dung (CP) và DVERSE.',
  '[
    {"heading": "Quyền sử dụng", "body": "Bạn được phép đọc nội dung cho mục đích cá nhân, phi thương mại. Không sao chép, phân phối hoặc tái xuất bản nội dung khi chưa có sự cho phép."},
    {"heading": "Tài khoản", "body": "Bạn chịu trách nhiệm bảo mật thông tin đăng nhập. DVERSE có quyền khóa tài khoản vi phạm điều khoản hoặc hành vi lạm dụng."}
  ]'::jsonb
),
(
  'lien-he',
  'Liên hệ hỗ trợ',
  'Hỗ trợ',
  'Gửi yêu cầu hỗ trợ hoặc phản hồi cho đội ngũ DVERSE.',
  '[]'::jsonb
);

INSERT INTO faq_items (question, answer, sort_order) VALUES
(
  'DVERSE có miễn phí không?',
  'Phần lớn nội dung miễn phí. Một số chương có thể yêu cầu mở khóa bằng xu hoặc chờ miễn phí.',
  1
),
(
  'Tôi có thể đọc khi chưa đăng nhập không?',
  'Có. Bạn có thể duyệt và đọc nội dung miễn phí với tài khoản khách. Đăng nhập để lưu tiến độ và yêu thích.',
  2
),
(
  'Làm sao báo cáo nội dung vi phạm?',
  'Dùng nút báo cáo trên trang truyện hoặc trong reader. Đội ngũ sẽ xử lý trong 24–48 giờ.',
  3
);

INSERT INTO contact_settings (id, support_email, hotline, form_enabled, form_intro, form_success_message) VALUES
(
  '00000000-0000-0000-0000-000000000016',
  'support@dverse.vn',
  NULL,
  true,
  'Điền biểu mẫu bên dưới — chúng tôi phản hồi qua email trong 1–2 ngày làm việc.',
  'Đã gửi yêu cầu. Cảm ơn bạn đã liên hệ DVERSE!'
);

INSERT INTO permissions (id, code, module, description) VALUES
  ('00000000-0000-0000-0016-000000000001', 'layout.view', 'layout', 'View layout & info pages'),
  ('00000000-0000-0000-0016-000000000002', 'layout.create', 'layout', 'Create banners & FAQ'),
  ('00000000-0000-0000-0016-000000000003', 'layout.edit', 'layout', 'Edit layout content'),
  ('00000000-0000-0000-0016-000000000004', 'layout.delete', 'layout', 'Delete banners & FAQ')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions WHERE code LIKE 'layout.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions WHERE code LIKE 'layout.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000003', id FROM permissions
WHERE code IN ('layout.view', 'layout.create', 'layout.edit')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000007', id FROM permissions WHERE code = 'layout.view'
ON CONFLICT DO NOTHING;
