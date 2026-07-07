# DVERSE — Tài liệu kiến trúc & chức năng (Phase 1)

> Cập nhật: tháng 7/2026  
> Phạm vi: monorepo **DVERSE Phase 1** — CMS quản trị nội dung, API backend, web đọc truyện end-user.

### Đã làm (In scope)

| Hạng mục | Trạng thái |
|----------|------------|
| CMS Auth + RBAC + CP scope | ✅ |
| Content Provider management | ✅ |
| Series catalog (series/oneshot, manga/LN) | ✅ |
| Chapter CRUD + MinIO upload | ✅ |
| Chapter workflow (submit → publish/schedule) | ✅ |
| Schedule worker auto-publish | ✅ |
| Global chapter review queue | ✅ |
| App user admin (view, ban) | ✅ |
| CMS user + Roles matrix | ✅ |
| Dashboard KPI + charts | ✅ |
| Web đọc truyện cơ bản | ✅ |
| App API: library, comments, ratings | ✅ |
| i18n CMS (tiếng Việt) | ✅ |
| RBAC session refresh (middleware + invalidate) | ✅ |

### Chưa làm / ngoài scope (Out of scope)

| Hạng mục |
|----------|
| Mobile app native |
| Monetization (coin thật, thanh toán) |
| Push notification, banner quảng cáo |
| Analytics nâng cao (chỉ có permission seed) |
| Reader engine phức tạp (offline, DRM) |
| Đa ngôn ngữ CMS (chỉ VI; chưa có locale EN switch) |
| 2FA CMS (field có trong model, UI chưa) |

---

## 1. Tổng quan

**DVERSE** là nền tảng đọc truyện tranh / webtoon / tiểu thuyết. Phase 1 tập trung vào:

- **CMS Admin** — quản trị nhà cung cấp nội dung (CP), catalog series/chapter, duyệt & xuất bản, quản lý user.
- **Backend API** — một server Go phục vụ cả CMS (`/api/v1/cms/*`) và ứng dụng đọc (`/api/v1/app/*`).
- **Web** — trang đọc truyện cho người dùng cuối (Next.js).

Ba thành phần chạy song song trong Docker Compose dev, dùng chung PostgreSQL, Redis và MinIO.

---

## 2. Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Client layer                                │
├──────────────────────────┬──────────────────────────────────────────┤
│   CMS Admin (Vite)       │   Web end-user (Next.js)                 │
│   localhost:5173         │   localhost:3000                         │
│   React 19 + TanStack    │   App Router + React Query               │
└────────────┬─────────────┴──────────────────┬───────────────────────┘
             │  Bearer JWT (CMS)               │  Bearer JWT (App) + Guest
             ▼                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│              Backend API — Go/Gin — localhost:8080                  │
│  ┌─────────────────────┐    ┌─────────────────────┐                 │
│  │  /api/v1/cms/*      │    │  /api/v1/app/*      │                 │
│  │  CMS Auth + RBAC    │    │  App Auth + Guest   │                 │
│  └─────────────────────┘    └─────────────────────┘                 │
│  Handler → Repository → GORM                                        │
│  ScheduleWorker (background, mỗi 1 phút)                            │
└────────────┬──────────────────┬──────────────────┬──────────────────┘
             ▼                  ▼                  ▼
      ┌────────────┐     ┌────────────┐     ┌────────────┐
      │ PostgreSQL │     │   Redis    │     │   MinIO    │
      │   :5433    │     │   :6379    │     │ :9000/9001 │
      │  Schema +  │     │  Sessions  │     │  Ảnh/file  │
      │ migrations │     │  CMS cache │     │  chapter   │
      └────────────┘     └────────────┘     └────────────┘
```

### Luồng dữ liệu chính

| Luồng | Mô tả |
|-------|--------|
| Upload chapter | CMS → `POST /chapters/:id/pages` → MinIO → metadata trong Postgres |
| Duyệt & xuất bản | CMS workflow → `submit → approve → publish/schedule` → Web hiển thị khi `status = published` |
| Đọc truyện | Web → `GET /app/chapters/:id/read` → ảnh/text từ MinIO qua `/api/v1/files/*` |
| Phân quyền CMS | JWT + Redis session → middleware đọc DB mỗi request → permissions + CP scope |

---

## 3. Công nghệ sử dụng

### Backend

| Thành phần | Công nghệ |
|------------|-----------|
| Runtime | Go |
| HTTP framework | Gin |
| ORM | GORM |
| DB | PostgreSQL 16 |
| Cache / Session | Redis 7 |
| Object storage | MinIO (S3-compatible) |
| Auth | JWT (CMS + App tách biệt) |
| API docs | Swagger (`/swagger/index.html`) |
| Migrations | SQL files trong `backend/migrations/` |

### CMS Admin

| Thành phần | Công nghệ |
|------------|-----------|
| Build | Vite 8 |
| UI | React 19, Tailwind CSS 4, Radix UI |
| Routing | TanStack Router (file-based) |
| Server state | TanStack Query |
| Form | React Hook Form + Zod |
| State local | Zustand (auth store) |
| i18n | i18next + react-i18next |
| Charts | Recharts |
| Drag & drop | @dnd-kit (sắp xếp chapter/trang) |
| Animation | GSAP |
| Test | Vitest + Playwright browser |

### Web

| Thành phần | Công nghệ |
|------------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Data | TanStack Query, Axios |
| Auth | Zustand + JWT refresh token |

---

## 4. Backend (Go/Gin)

### Cấu trúc package

```
backend/
├── cmd/api/main.go          # Entry: migrate → seed → router → listen
├── internal/
│   ├── auth/                # JWT parse/issue, permission check
│   ├── cache/               # Redis session (CMS)
│   ├── config/              # Env config
│   ├── database/            # Postgres + Redis connect, migrations
│   ├── handler/
│   │   ├── cms/             # CMS handlers (auth, series, chapter, users…)
│   │   └── app/             # App handlers (home, read, library, comments…)
│   ├── middleware/          # CORS, CmsAuth, AppAuth, RequirePermission
│   ├── models/              # GORM models
│   ├── repository/          # Data access layer
│   ├── router/              # Route registration
│   ├── seed/                # Dev seed (admin, demo data)
│   ├── service/             # ScheduleWorker, upload helpers
│   └── storage/             # MinIO client
└── migrations/              # 000001–000012 SQL migrations
```

### API surface

#### CMS API — prefix `/api/v1/cms`

| Nhóm | Endpoint chính | Permission mẫu |
|------|----------------|----------------|
| **Auth** | `POST /auth/login`, `logout`, `GET /auth/me` | — |
| **Dashboard** | `GET /dashboard/stats`, `pending-chapters`, `cp/:id/stats` | Theo route |
| **Content Providers** | CRUD, export CSV, summary, storage stats | `cp_management.*` |
| **Taxonomy** | `GET/POST /genres`, `/tropes`, `/moods` | — |
| **Series** | List, CRUD, archive, duplicate, audit, related, export | `series.*` |
| **Chapters** | CRUD, upload pages, reorder, workflow actions, text content, versions | `chapter.*` |
| **App Users** | List, get, ban, status | `user.*` |
| **CMS Users** | CRUD, reset password, CP assignments | `cms_user.*` |
| **Roles** | CRUD, permissions matrix, set permissions | `cms_user.*` |
| **Uploads** | `POST /uploads` (ảnh tổng quát) | Authenticated |

#### App API — prefix `/api/v1/app`

| Nhóm | Endpoint chính |
|------|----------------|
| **Auth** | guest, login, register, refresh, OAuth (Google/Facebook) |
| **Browse** | home, rankings, series list/detail, chapter read/preview |
| **Social** | comments, reactions, ratings, reports |
| **Library** | reading progress, favorites, following, completed |
| **Account** | profile, password, settings |



## 5. CMS Admin (React/Vite)

### Kiến trúc frontend

```
cms-admin/src/
├── routes/                  # TanStack Router — file-based routing
│   ├── _authenticated/      # Layout có auth guard
│   ├── (auth)/              # sign-in, sign-up, forgot-password, otp
│   └── (errors)/            # 401, 403, 404, 500, 503
├── features/                # Feature modules (domain-driven)
├── components/              # UI shared (layout, cms, data-table, ui)
├── lib/                     # API client, permissions, i18n, utils
├── locales/vi/              # JSON namespaces tiếng Việt
├── hooks/                   # useSidebarData, usePermissionLabel…
└── stores/                  # auth-store (Zustand)
```

## 6. Web end-user (Next.js)

### Trang đã có

| Route | Chức năng |
|-------|-----------|
| `/` | Trang chủ — hero, block nội dung, series đang theo dõi |
| `/truyen/[slug]` | Chi tiết series |
| `/chuong/[id]` | Đọc chapter (reader) |
| `/tim-kiem` | Tìm kiếm |
| `/bang-xep-hang` | Bảng xếp hạng |
| `/thu-vien` | Thư viện đọc (cần đăng nhập) |
| `/tai-khoan` | Tài khoản |
| `/dang-nhap`, `/dang-ky`, `/quen-mat-khau` | Auth |
| `/faq`, `/chinh-sach`, `/dieu-khoan` | Trang tĩnh |


## 7. Cơ sở dữ liệu & lưu trữ

### Schema chính (PostgreSQL)

Tham chiếu đầy đủ: `docs/schema.dbml`.

| Bảng | Vai trò |
|------|---------|
| `roles`, `permissions`, `role_permissions` | RBAC |
| `cms_users`, `cms_user_cp` | User CMS + gán CP |
| `content_providers` | Nhà cung cấp nội dung |
| `series`, `series_genres/tropes/moods`, `series_related` | Catalog truyện |
| `chapters`, `chapter_pages`, `chapter_text_content` | Nội dung chapter |
| `chapter_approval_logs`, `chapter_versions`, `audit_logs` | Lịch sử duyệt & audit |
| `users` (app_users) | Người dùng end-user |
| `reading_progress`, `user_favorites`, `series_follows` | Thư viện app |
| `comments`, `comment_reactions`, `series_ratings`, `reports` | Tương tác xã hội |

### Migrations (12 file)

| Migration | Nội dung |
|-----------|----------|
| `000001_schema` | Schema gốc Phase 1 |
| `000002_seed` | Permissions, roles, taxonomy mẫu |
| `000003_audit_and_logs` | Audit log, approval log |
| `000004_series_license_owner` | License owner series |
| `000005_chapter_reading_meta` | Metadata đọc chapter |
| `000006_series_format` | `format`: manga / light_novel |
| `000007_series_type` | `type`: series / oneshot |
| `000008_drop_reading_direction` | Bỏ reading direction |
| `000009_chapter_thumbnail` | Thumbnail chapter |
| `000010_app_user_features` | Features app user |
| `000011_web_upgrade` | Nâng cấp web |
| `000012_rename_viewer_role` | Đổi tên role Viewer |

### MinIO

- Bucket: `dverse`
- Lưu: ảnh trang chapter, thumbnail series/chapter, file upload CMS.
- Truy cập qua backend proxy `/api/v1/files/*`.

### Redis

- CMS session: `token_id` → `cms_user_id` (TTL theo JWT expiry).
- Hỗ trợ logout, logout-all, invalidate sessions khi đổi role permissions.

---

## 8. Xác thực & phân quyền (RBAC)

### Vai trò mặc định (seed)

| Role | Mô tả ngắn |
|------|------------|
| **Super Admin** | Toàn quyền, kể cả tạo CMS user |
| **Admin** | Gần full, trừ `cms_user.create` |
| **CP Manager** | Quản lý CP được gán — duyệt, publish, schedule chapter |
| **CP Editor** | Upload/chỉnh sửa chapter, không duyệt |
| **Moderator** | *(seed permissions — có thể mở rộng)* |
| **Finance Viewer** | *(seed permissions — có thể mở rộng)* |
| **Viewer** | Chỉ `*.view` permissions |

### Ma trận permission (26 quyền)

Nhóm theo module:

| Module | Permissions |
|--------|-------------|
| `cp_management` | view, create, edit, suspend |
| `series` | view, create, edit, delete, publish |
| `chapter` | view, upload, edit, delete, approve, publish, schedule |
| `user` | view, ban, export |
| `cms_user` | view, create, edit |
| `analytics` | view, view_own_cp |

### CP scope

- Bảng `cms_user_cp` liên kết CMS user ↔ Content Provider.
- Repository filter series/chapter theo `cpIds` trong JWT claims.
- CP Manager test: `cpm1@gmail.com` (gán CP cụ thể).

### Đồng bộ quyền real-time

| Cơ chế | Mô tả |
|--------|--------|
| **Middleware DB refresh** | Mỗi request CMS đọc lại permissions từ DB → API luôn enforce đúng |
| **Session invalidation** | Đổi role matrix → xóa Redis sessions → user phải login lại |
| **Frontend** | `/auth/me` gọi khi chưa có user; sidebar/route guard theo permissions trong store (có thể stale đến khi F5 hoặc bị kick session) |

---