# DVERSE — Tài liệu kiến trúc & chức năng (Phase 1)

> Cập nhật: tháng 7/2026  
> Phạm vi: monorepo **DVERSE Phase 1** — CMS quản trị nội dung, API backend, web đọc truyện end-user.

---

## Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Kiến trúc hệ thống](#2-kiến-trúc-hệ-thống)
3. [Công nghệ sử dụng](#3-công-nghệ-sử-dụng)
4. [Backend (Go/Gin)](#4-backend-gogin)
5. [CMS Admin (React/Vite)](#5-cms-admin-reactvite)
6. [Web end-user (Next.js)](#6-web-end-user-nextjs)
7. [Cơ sở dữ liệu & lưu trữ](#7-cơ-sở-dữ-liệu--lưu-trữ)
8. [Xác thực & phân quyền (RBAC)](#8-xác-thực--phân-quyền-rbac)
9. [Quy trình Chapter (Workflow)](#9-quy-trình-chapter-workflow)
10. [Chức năng theo module](#10-chức-năng-theo-module)
11. [Đa ngôn ngữ (i18n)](#11-đa-ngôn-ngữ-i18n)
12. [Môi trường phát triển](#12-môi-trường-phát-triển)
13. [Phạm vi Phase 1](#13-phạm-vi-phase-1)
14. [Cấu trúc thư mục](#14-cấu-trúc-thư-mục)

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

#### File serving

- `GET /api/v1/files/*objectName` — public download từ MinIO (ảnh chapter, thumbnail…).

### Background jobs

**ScheduleWorker** (`internal/service/schedule_worker.go`):

- Chạy mỗi **1 phút**.
- Tìm chapter `status = scheduled` và `scheduled_at <= now`.
- Tự chuyển sang `published`, ghi `ChapterApprovalLog` action `auto_publish`.
- Cập nhật `first_chapter_published_at` của series nếu cần.

### Middleware quan trọng

**`CmsAuth`** — xác thực mọi request CMS protected:

1. Parse `Authorization: Bearer <JWT>`.
2. Kiểm tra session trong Redis (`token_id → cms_user_id`).
3. **Đọc lại user từ DB** — refresh `roleId`, `roleName`, `permissions`, `cpIds` vào claims (đảm bảo quyền luôn mới sau khi admin đổi Roles matrix).
4. Gắn `cmsClaims` vào Gin context.

**`RequirePermission(code)`** — kiểm tra permission trong claims; trả `403` nếu thiếu.

**CP scope** — CP Manager/Editor chỉ thao tác series/chapter thuộc CP được gán (`cms_user_cp`).

### Session invalidation khi đổi quyền

Khi Super Admin lưu **Roles permissions matrix** (`PUT /roles/:id/permissions`):

1. Cập nhật `role_permissions` trong DB.
2. Lấy danh sách `cms_user_id` theo `role_id`.
3. Gọi `DeleteAllUserSessions` trên Redis cho từng user → buộc đăng nhập lại để nhận quyền mới.

---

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

### Routing & auth guard

File `routes/_authenticated/route.tsx`:

1. Kiểm tra `accessToken` trong Zustand — không có → redirect `/sign-in`.
2. Nếu chưa có `user` → gọi `GET /auth/me` một lần, lưu vào store.
3. Kiểm tra `canAccessRoute(pathname, permissions)` — không đủ quyền → `/errors/forbidden`.

Sidebar lọc menu theo permission (`filterSidebarData`).

### API client

- Axios instance trong `lib/api/client.ts`.
- Gắn Bearer token từ auth store.
- Module API tách file: `series.ts`, `chapters.ts`, `content-providers.ts`, `cms-users.ts`, `roles.ts`…

### UI patterns

| Pattern | Mô tả |
|---------|--------|
| **CmsPageHeader** | Tiêu đề trang + eyebrow + actions |
| **BezelCard** | Card nội dung có viền bezel |
| **StatusPill** | Badge trạng thái chapter/series (dùng i18n) |
| **CmsTablePagination** | Phân trang danh sách CMS |
| **ConfirmDialog** | Xác nhận hành động nguy hiểm |
| **ConfigDrawer** | Cài đặt theme/sidebar/layout |

---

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

### Auth model

- **Guest**: tự tạo qua `POST /app/auth/guest` — đọc free, không bình luận/thư viện.
- **Registered**: email/password hoặc OAuth — JWT + refresh token trong `localStorage`.
- CMS và App **không dùng chung** session.

### Reader

Components trong `web/src/components/reader/`:

- `chapter-reader-view`, `chapter-pages` — đọc ảnh dọc/ngang.
- `reader-progress-bar`, `chapter-picker`, `end-chapter-cta`.

---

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

## 9. Quy trình Chapter (Workflow)

### Trạng thái chapter

```
draft → pending_review → approved → published
                              ↘ scheduled → (auto) published
published → unpublish → hidden
```

| Status | Ý nghĩa |
|--------|---------|
| `draft` | Bản nháp — upload/chỉnh sửa nội dung |
| `pending_review` | Đã submit — chờ moderator |
| `approved` | Đã duyệt — sẵn sàng publish hoặc schedule |
| `scheduled` | Đã lên lịch — worker tự publish |
| `published` | Đang live — hiển thị trên web |
| `hidden` | Đã gỡ xuất bản |

### Hành động workflow

| Action | Permission | Từ status |
|--------|------------|-----------|
| `submit` | `chapter.edit` | draft |
| `approve` / `reject` | `chapter.approve` | pending_review |
| `publish` | `chapter.publish` | approved, scheduled, hidden |
| `schedule` | `chapter.schedule` | approved |
| `unschedule` | `chapter.schedule` | scheduled |
| `unpublish` | `chapter.publish` | published |

### Định dạng nội dung

| Format | Mô tả | Editor CMS |
|--------|-------|------------|
| **manga** | Truyện tranh — upload ảnh trang | Page editor, drag reorder, preview reader |
| **light_novel** | Truyện chữ — text/markdown | Text editor, import .txt/.docx |

### Loại series

| Type | Mô tả |
|------|-------|
| `series` | Nhiều chapter, pipeline đầy đủ |
| `oneshot` | Đúng 1 chapter |

### Tính năng chapter nâng cao (CMS)

- Upload nhiều ảnh, reorder trang (dnd-kit).
- Bulk publish theo series hoặc chọn nhiều chapter.
- Import EPUB/PDF (parse → tạo chapter).
- Unlock settings: free, coin, WFF, VIP, ticket…
- Thumbnail chapter, preview %, special tags.
- Approval timeline, audit log, version history.
- Reader preview modal (dọc/ngang).
- Global chapter queue (`/chapters`) — duyệt cross-series.

---

## 10. Chức năng theo module

### 10.1 Dashboard (`/`)

- KPI strip: series, chapters, CP, pending reviews.
- Biểu đồ pipeline chapter (theo trạng thái).
- Biểu đồ volume nội dung theo thời gian.
- Panel chapter chờ duyệt — link nhanh tới chapter/series.

### 10.2 Content Providers (`/content-providers`)

- Danh sách CP có phân trang, lọc trạng thái.
- Tạo/sửa CP: thông tin liên hệ, hợp đồng, revenue share, specialty tags.
- Trang chi tiết CP: summary, storage stats, danh sách series.
- Export CSV.

### 10.3 Series (`/series`)

- Catalog: tìm kiếm, lọc CP/format/genre/status/archive, sắp xếp.
- Tạo series: type (series/oneshot), format, taxonomy, ảnh bìa.
- Sửa series: metadata đầy đủ, license, related titles, SEO, content warnings.
- Archive / unarchive, duplicate, xóa.
- Audit log thay đổi series.
- Bulk import chapters (EPUB/PDF).

### 10.4 Chapters

| Route | Chức năng |
|-------|-----------|
| `/chapters` | Hàng chờ duyệt toàn hệ thống |
| `/series/:id/chapters` | Danh sách chapter theo series, reorder, bulk publish |
| `/series/:id/chapters/new` | Tạo chapter mới |
| `/chapters/:id` | Chi tiết — metadata, editor, workflow panel |

### 10.5 App Users (`/app-users`)

- Danh sách người dùng app (end-user).
- Ban user, đổi trạng thái.
- Xem thông tin: nickname, email, nguồn đăng ký.

### 10.6 CMS Users (`/cms-users`)

- CRUD user CMS.
- Gán role, gán CP (cho CP Manager/Editor).
- Reset mật khẩu, kích hoạt/vô hiệu hóa.

### 10.7 Roles (`/roles`)

- Ma trận permission theo module (nhóm + nhãn tiếng Việt).
- Tạo/sửa/xóa custom role.
- Super Admin role không thể sửa permissions.
- Lưu matrix → invalidate sessions users thuộc role đó.

### 10.8 Settings (`/settings`)

- Profile: tên, email, avatar.
- Account, Appearance, Notifications, Display — form UI (một số là template shadcn).

### 10.9 Web end-user

- Khám phá, đọc, tìm kiếm, xếp hạng.
- Đăng ký/đăng nhập/guest.
- Thư viện, theo dõi series, tiến độ đọc.
- Bình luận, đánh giá, báo cáo (API đã có).

---

## 11. Đa ngôn ngữ (i18n)

CMS Admin sử dụng **react-i18next**, mặc định **tiếng Việt** (`lng: 'vi'`).

### Cấu trúc

```
cms-admin/src/
├── lib/i18n.ts              # Init + translateApiMessage()
├── locales/
│   ├── index.ts             # Export viResources
│   └── vi/*.json            # 18 namespaces
└── types/i18next.d.ts       # Type-safe keys
```

### Namespaces

| Namespace | Nội dung |
|-----------|----------|
| `common` | Nút, label chung, toast |
| `sidebar` | Menu điều hướng |
| `auth` | Đăng nhập, đăng ký, OTP |
| `errors` | 401/403/404/500/503, API messages |
| `dashboard` | KPI, charts, pending panel |
| `roles` | Ma trận quyền + nhãn module |
| `workflow` | Status, actions, pipeline steps |
| `contentProviders` | CP list + detail + form |
| `appUsers`, `cmsUsers` | Quản lý user |
| `series` | Catalog, edit, filters, import |
| `chapters` | Toàn bộ chapter UI |
| `settings` | Cài đặt tài khoản |
| `components` | Shared: pagination, config drawer, CP select… |
| `tasks`, `users`, `chats`, `apps` | Demo routes (ẩn sidebar) |

### Patterns

- Component: `useTranslation('namespace', { keyPrefix: '...' })`.
- Non-React lib: `i18n.t('workflow:actions.publish')`.
- Zod validation: `useMemo(() => z.object({...}), [t])`.
- API errors: `translateApiMessage()` map message EN → VI.
- Permission labels: `usePermissionLabel()`, `group-permissions.ts`.

---

## 12. Môi trường phát triển

### Khởi động nhanh

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
```

### URL & tài khoản

| Dịch vụ | URL |
|---------|-----|
| CMS Admin | http://localhost:5173 |
| Web | http://localhost:3000 |
| API | http://localhost:8080/api/v1/health |
| Swagger | http://localhost:8080/swagger/index.html |
| MinIO Console | http://localhost:9001 |

**CMS login:** `admin@dverse.local` / `admin123`  
Chi tiết: `docs/dev-accounts.md`

### Docker services

| Container | Port | Volume đặc biệt |
|-----------|------|-----------------|
| `dverse-postgres` | 5433→5432 | `postgres_data` |
| `dverse-redis` | 6379 | `redis_data` |
| `dverse-minio` | 9000, 9001 | `minio_data` |
| `dverse-backend-dev` | 8080 | mount `./backend` |
| `dverse-frontend-dev` | 5173 | mount `./cms-admin` + `frontend_node_modules` |
| `dverse-web-dev` | 3000 | mount `./web` + `web_node_modules` |

### Lưu ý dev

- Sau khi thêm npm package trong CMS: `docker compose -f docker-compose.dev.yml exec frontend pnpm install`.
- Web chỉ hiển thị series có **ít nhất 1 chapter published**.
- Seed CMS admin chỉ chạy khi bảng `cms_users` trống.

---

## 13. Phạm vi Phase 1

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

## 14. Cấu trúc thư mục

```
dverse/
├── backend/                 # Go API server
├── cms-admin/               # React CMS (Vite)
├── web/                     # Next.js end-user site
├── docs/
│   ├── architecture-vi.md   # ← tài liệu này
│   ├── dev-accounts.md      # Tài khoản dev
│   └── schema.dbml          # Database diagram
├── docker-compose.dev.yml   # Dev stack
├── .env.example
└── README.md
```

---

## Phụ lục: Sơ đồ RBAC request

```mermaid
sequenceDiagram
    participant CMS as CMS Admin
    participant API as Backend API
    participant Redis as Redis
    participant DB as PostgreSQL

    CMS->>API: Request + Bearer JWT
    API->>API: Parse JWT claims
    API->>Redis: GetSession(token_id)
    Redis-->>API: cms_user_id
    API->>DB: GetCmsUserByID + permissions + cpIds
    DB-->>API: Fresh role & permissions
    API->>API: RequirePermission(check)
    API->>DB: Business logic (scoped by cpIds)
    API-->>CMS: Response
```

---

## Phụ lục: Sơ đồ Chapter workflow

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> pending_review: submit
    pending_review --> approved: approve
    pending_review --> draft: reject
    approved --> published: publish
    approved --> scheduled: schedule
    scheduled --> published: auto (worker)
    scheduled --> published: publish now
    published --> hidden: unpublish
    hidden --> published: publish
```

---

*Tài liệu này mô tả trạng thái codebase tại Phase 1. Khi thêm tính năng mới, cập nhật các mục tương ứng trong file này.*
