# Tài khoản dev — DVERSE

Tài liệu tham chiếu nhanh khi phát triển local. **Chỉ dùng môi trường dev** — không dùng mật khẩu này trên production.

---

## URL dịch vụ

| Dịch vụ | URL | Ghi chú |
|---------|-----|---------|
| Web (end-user) | http://localhost:3000 | Next.js |
| CMS Admin | http://localhost:5173 | React + Vite |
| Backend API | http://localhost:8080/api/v1 | Go/Gin |
| Swagger | http://localhost:8080/swagger/index.html | API docs |
| MinIO Console | http://localhost:9001 | Quản lý file/ảnh |
| PostgreSQL | `localhost:5433` | DB `dverse` |

Khởi động stack:

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
```

---

## CMS Admin (`cms-admin`)

Đăng nhập tại http://localhost:5173/sign-in

| Email | Mật khẩu | Vai trò | Ghi chú |
|-------|----------|---------|---------|
| `admin@dverse.local` | `admin123` | Super Admin | Tạo tự động lần đầu backend chạy (seed) |

- Seed chỉ chạy khi bảng `cms_users` **trống** (DB mới).
- Tạo thêm user CMS: menu **CMS Users** (cần quyền Super Admin / Admin).

---

## Web end-user (`web`)

Đăng nhập tại http://localhost:3000/dang-nhap

### Guest (mặc định)

| Cách dùng | Chi tiết |
|-----------|----------|
| Tự động | Lần đầu mở web, app gọi `POST /api/v1/app/auth/guest` và tạo session khách |
| Quyền | Đọc nội dung free, duyệt trang; yêu thích / bình luận / thư viện cần đăng ký |

Không có email/mật khẩu — session lưu qua JWT + refresh token trong `localStorage`.

### Đăng ký tài khoản mới

| Cách | URL |
|------|-----|
| Form đăng ký | http://localhost:3000/dang-ky |

Tự tạo email + mật khẩu (tối thiểu 6 ký tự). Ví dụ dev:

| Email (tự đặt) | Mật khẩu (tự đặt) | Ghi chú |
|----------------|-------------------|---------|
| `dev@dverse.local` | `dev123456` | Tạo qua `/dang-ky` khi cần test login |

### User mẫu trong DB (seed)

Các bản ghi sau được seed cùng CMS admin **không có mật khẩu** — chỉ để xem trong CMS (App Users), **không đăng nhập web được**:

| Nickname | Email | Mật khẩu |
|----------|-------|----------|
| reader1 | `reader1@example.com` | *(không có)* |
| reader2 | `reader2@example.com` | *(không có)* |

---

## Hạ tầng

### PostgreSQL

| Biến | Giá trị mặc định |
|------|------------------|
| User | `dverse` |
| Password | `dverse` |
| Database | `dverse` |
| Port (host) | `5433` |

```bash
psql postgres://dverse:dverse@localhost:5433/dverse
```

### MinIO

| Trường | Giá trị |
|--------|--------|
| Console | http://localhost:9001 |
| Access Key | `minioadmin` |
| Secret Key | `minioadmin` |
| Bucket | `dverse` |

### Redis

| Trường | Giá trị |
|--------|--------|
| Host | `localhost:6379` |
| Password | *(trống)* |

### JWT (backend dev)

| Biến | Giá trị mặc định |
|------|------------------|
| `JWT_SECRET` | `dverse-dev-secret-change-in-production` |
| `JWT_EXPIRY_HOURS` | `24` |

---

## Dữ liệu demo (seed)

Khi DB trống, seed tạo thêm:

| Loại | Tên | Slug / ghi chú |
|------|-----|----------------|
| Content Provider | Demo Publisher | — |
| Series | Demo Series | `demo-series` |
| App users | reader1, reader2 | Không có password |

Nội dung thật (series/chapter đã publish) do bạn thêm qua CMS — web chỉ hiển thị series có **ít nhất 1 chapter published**.

---

## Ghi chú nhanh

1. **CMS vs Web** — JWT và session tách biệt (`/api/v1/cms/*` vs `/api/v1/app/*`).
2. **Reset seed CMS admin** — xóa volume Postgres hoặc xóa hết `cms_users` rồi restart backend.
3. **Web guest bị kẹt** — xóa `dverse-refresh-token` trong localStorage và refresh trang.
4. **Onboarding popup** — xóa `dverse-onboarding-seen` trong localStorage để hiện lại.
