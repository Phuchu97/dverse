---
name: DVERSE Web End-User
overview: "Khởi tạo app Next.js trong `web/`, build backend public API (`/api/v1/app/*`), thiết kế nâng cấp từ TruyenDex theo brand DVERSE. MVP ưu tiên: khám phá + đọc truyện (guest + auth cơ bản), bám [tài liệu giải pháp](https://docs.google.com/document/d/1wGv5hKZZhzsForG5IIJWDqq7E8zRRUNJVAOWol8f0JY/edit)."
todos:
  - id: phase-0-scaffold
    content: "Phase 0: Scaffold Next.js trong web/, design tokens DVERSE teal, layout shell, GSAP setup, Docker service"
    status: completed
  - id: phase-1-backend
    content: "Phase 1: Backend /api/v1/app/* — migrations, auth guest, home/series/chapter read APIs, Swagger"
    status: completed
  - id: phase-2-explore
    content: "Phase 2: Web homepage + search + series detail (doc 3.3), SeriesCard, ContentBlockSection"
    status: completed
  - id: phase-3-reader
    content: "Phase 3: Chapter reader webtoon/novel (doc 3.5), progress, prev/next, preview unlock"
    status: completed
  - id: phase-4-auth
    content: "Phase 4: Auth cơ bản login/register + guest merge (doc 3.1 partial)"
    status: completed
  - id: phase-5-library
    content: "Phase 5: Thư viện đang đọc + yêu thích (doc 3.4)"
    status: completed
  - id: phase-6-social
    content: "Phase 6: Comments, ratings, reports (doc 3.6)"
    status: completed
  - id: phase-7-8-account
    content: "Phase 7–8: Account settings (3.2), onboarding + info pages (3.7, 3.8)"
    status: completed
isProject: false
---

# Plan: DVERSE Web End-User (Next.js + Backend)

## Bối cảnh & ràng buộc

| Hiện trạng | Hệ quả |
|------------|--------|
| Chưa có folder [`web/`](web/) | Greenfield Next.js App Router |
| Backend chỉ có [`/api/v1/cms/*`](backend/internal/router/router.go) | Cần namespace mới `/api/v1/app/*` |
| DB có `users`, `series`, `chapters` nhưng **thiếu** reading_progress, favorites, comments, banners | Cần migrations mới theo từng phase |
| [`cms-admin`](cms-admin/) đã dùng GSAP | **Chọn GSAP** (`gsap` + `@gsap/react`) — tái sử dụng pattern từ [`cms-admin/src/lib/gsap/`](cms-admin/src/lib/gsap/); không thêm anime.js để tránh 2 engine animation |
| TruyenDex ([`/Users/imacdolphin/Desktop/truyendex`](file:///Users/imacdolphin/Desktop/truyendex)) | Reference UX: homepage blocks, manga tile, vertical reader, chapter nav — **không copy MangaDex API** |

**MVP đã chốt:** Đọc truyện trước (3.3 + 3.5 một phần) + backend song song.

**Nguồn nghiệp vụ:** [Dverse_Tài liệu giải pháp](https://docs.google.com/document/d/1wGv5hKZZhzsForG5IIJWDqq7E8zRRUNJVAOWol8f0JY/edit) — nhóm user 3.1–3.8.

```mermaid
flowchart TB
  subgraph webApp [web Next.js :3000]
    Pages[App Router pages]
    Reader[Chapter Reader]
    Design[Design System + GSAP]
  end
  subgraph backend [backend Go :8080]
    AppAPI["/api/v1/app/*"]
    CMS["/api/v1/cms/*"]
    Repo[repository + service]
  end
  subgraph infra [Infra]
    PG[(PostgreSQL)]
    MinIO[(MinIO images)]
    Redis[(Redis sessions)]
  end
  Pages --> AppAPI
  Reader --> AppAPI
  AppAPI --> Repo
  CMS --> Repo
  Repo --> PG
  Repo --> MinIO
  AppAPI --> Redis
```

---

## Design direction (TruyenDex → DVERSE premium)

Tham chiếu skill **redesign-existing-projects** + **design-taste-frontend-v1**:

| TruyenDex (giữ) | Nâng cấp (DVERSE) |
|-----------------|-------------------|
| Layout reader: control bar + vertical scroll | Giữ cấu trúc [`truyendex/.../chuong/`](file:///Users/imacdolphin/Desktop/truyendex/src/components/nettrom/chuong/) nhưng code mới trong `web/` |
| Màu cam `#ff9601` | **Accent DVERSE teal** `#40C4D4` (logo [`logo-dverse.jpeg`](cms-admin/public/images/logo-dverse.jpeg)) |
| SCSS legacy 6000 dòng | **Tailwind v4** + CSS variables trong `web/src/styles/` |
| Font mặc định | **Geist** + **Geist Mono** (tabular nums cho rank/views) |
| SWR | **TanStack Query v5** (đồng bộ cms-admin) |
| Lazy images | `next/image` + intersection observer + skeleton theo layout |

**Motion (GSAP):**
- Homepage: stagger section reveal (`ScrollTrigger` nhẹ, `prefers-reduced-motion` fallback)
- Reader: fade chapter control bar, không animate scroll position
- Page transition: wrapper client component (pattern [`PageTransition.tsx`](cms-admin/src/lib/gsap/PageTransition.tsx))

**Anti-slop:** Không purple gradient, không 3 cột feature cards, dark base `#0c1117` (không `#000`), card `bg-card/78 backdrop-blur-md`.

---

## Cấu trúc thư mục `web/` (đề xuất)

```
web/
├── src/
│   ├── app/
│   │   ├── (marketing)/          # landing, terms (3.8)
│   │   ├── (reader)/             # main UX
│   │   │   ├── page.tsx          # trang chủ (3.3)
│   │   │   ├── tim-kiem/         # search
│   │   │   ├── truyen/[slug]/    # series detail
│   │   │   └── chuong/[id]/      # reader (3.5)
│   │   ├── (auth)/               # dang-nhap, dang-ky (3.1 phase sau MVP)
│   │   └── api/                  # optional BFF routes
│   ├── components/
│   │   ├── layout/               # header, footer, mobile nav
│   │   ├── series/               # manga-tile, series-hero
│   │   ├── reader/               # chapter-control, lazy-pages, novel-view
│   │   └── ui/                   # shadcn primitives
│   ├── lib/
│   │   ├── api/                  # axios client → /api/v1/app
│   │   ├── gsap/
│   │   └── hooks/
│   ├── stores/                   # auth-store (zustand)
│   └── styles/
├── public/
├── Dockerfile.dev
├── next.config.ts
└── package.json
```

**Docker:** Thêm service `web` vào [`docker-compose.dev.yml`](docker-compose.dev.yml) port `3000`, `NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1`, CORS backend thêm `http://localhost:3000`.

---

## Phase 0 — Nền tảng monorepo (3–4 ngày)

**Mục tiêu:** Chạy được `web` trống + design tokens + layout shell.

- Scaffold Next.js 15 (App Router, TypeScript, Tailwind v4, pnpm)
- Cài: `@tanstack/react-query`, `zustand`, `axios`, `gsap`, `@gsap/react`, `zod`, `react-hook-form`
- Design tokens: `web/src/styles/theme.css` — teal accent, dark/light, spacing scale
- Layout: `SiteHeader` (logo DVERSE, search icon, auth slot), `SiteFooter`, mobile bottom nav
- Providers: `QueryClientProvider`, `ThemeProvider`, `AuthProvider` (stub)
- GSAP: `useGsapEntrance`, `prefers-reduced-motion` guard (copy/adapt từ cms-admin)
- **DoD:** `localhost:3000` hiện shell; hard refresh không lỗi; favicon = logo DVERSE

---

## Phase 1 — Backend public API MVP (5–7 ngày)

**Mục tiêu:** API đủ cho guest đọc nội dung published từ DB/MinIO.

### 1.1 Router & auth app

Tạo package mới:
- [`backend/internal/handler/app/`](backend/internal/handler/app/) — handlers
- [`backend/internal/middleware/app_auth.go`](backend/internal/middleware/) — JWT app user (tách khỏi CMS JWT)
- Wire trong [`backend/internal/router/router.go`](backend/internal/router/router.go):

```
/api/v1/app/
  POST   /auth/guest          # tạo guest session (doc 3.1)
  POST   /auth/login          # phone/email + password (phase 4 mở rộng)
  POST   /auth/refresh
  GET    /auth/me
  GET    /home                # banners + content blocks (hardcode phase 1)
  GET    /series              # list published, filter, search, pagination
  GET    /series/:slug        # detail + chapters published
  GET    /chapters/:id        # metadata + unlock check
  GET    /chapters/:id/read   # pages/text/file URLs (published only)
  GET    /chapters/:id/preview # tái dùng [`chapter_preview.go`](backend/internal/service/chapter_preview.go)
  POST   /reading-progress    # sync tiến độ (cần login)
```

**Quy tắc public:** Chỉ trả `series`/`chapters` có `status=published`, `is_deleted=false`, `is_archived=false`. Ảnh qua MinIO public URL hoặc signed URL.

### 1.2 Migrations MVP

File mới `backend/migrations/000009_app_user_features.up.sql`:

```sql
-- reading_progress (doc 3.4 resume)
-- user_favorites (doc 3.4 yêu thích)  
-- refresh_tokens (app JWT rotation)
-- search_history (doc 3.3, optional localStorage phase 1)
```

Bảng `users` đã có trong [`docs/schema.dbml`](docs/schema.dbml) — tái sử dụng, bổ sung `last_login_at` nếu cần.

### 1.3 Repository layer

- `ListPublishedSeries`, `SearchSeries`, `GetSeriesBySlug`
- `ListPublishedChaptersBySeries`, `GetChapterForRead` (pages + text)
- `UpsertReadingProgress`, `ListReadingProgress`
- Tách logic unlock (`free` / `coin` / `wff`) — MVP: chỉ `free` + guest preview theo `preview_pages_count`

### 1.4 Swagger

- Annotation `swagger_app_*.go` + `make swagger`

**DoD Phase 1:** Postman/curl gọi được home, search series, đọc chapter published; guest không thấy draft.

---

## Phase 2 — Web: Khám phá & hiển thị (doc 3.3) (5–7 ngày)

**Map TruyenDex → DVERSE:**

| Route | TruyenDex ref | Web route |
|-------|---------------|-----------|
| Homepage | [`nettrom/page.tsx`](file:///Users/imacdolphin/Desktop/truyendex/src/app/(nettrom)/nettrom/page.tsx) | `/` |
| Search | `tim-truyen-nang-cao` | `/tim-kiem` |
| Series detail | `truyen-tranh/[mangaId]` | `/truyen/[slug]` |

**Components:**
- `ContentBlockSection` — carousel/grid (featured, mới cập nhật, xếp hạng) — data từ `GET /app/home`
- `SeriesCard` — cover, title, status badge, chapter mới nhất (nâng cấp [`manga-tile.tsx`](file:///Users/imacdolphin/Desktop/truyendex/src/components/nettrom/manga-tile.tsx))
- `SeriesHero` — banner, synopsis, genre pills, nút "Đọc ngay"
- `ChapterList` — danh sách chapter published, sort by number
- `SearchBar` — debounce, gợi ý khi gõ (`GET /app/series?q=`)

**GSAP:** Stagger homepage blocks on scroll (mỗi section 1 lần).

**Guest (doc 3.1):** Đọc free content; nút follow/comment disabled → popup "Đăng nhập để tiếp tục".

**DoD Phase 2:** User guest duyệt homepage → search → series detail → click chapter.

---

## Phase 3 — Web: Reader (doc 3.5) (7–10 ngày)

**Core — tham chiếu TruyenDex reader stack:**

```
layout.tsx (SSR metadata)
  └── ChapterProvider
        ├── ChapterControl (title, prev/next, settings)
        └── ChapterPages | NovelReader
```

| Format | UI | API |
|--------|-----|-----|
| webtoon/manga | Vertical lazy images, `max-width` setting | `GET /chapters/:id/read` → `chapter_pages` |
| light_novel | Typography panel, font size | `chapter_text_content` |
| ebook | PDF embed / download link | `chapter_files` |

**Tính năng MVP reader:**
- Prev/Next chapter (keyboard ←/→)
- Reading progress: guest → `localStorage`; logged-in → `POST /reading-progress`
- Preview mode cho chapter khóa (gọi `/preview`)
- Loading: skeleton theo số trang; error state rõ ràng (không "Oops!")
- `min-h-[100dvh]` cho reader viewport

**GSAP:** Fade-in control bar; không block scroll performance.

**Defer sau MVP:** zoom pinch, bookmark per-page, horizontal manga mode, offline download (3.4).

**DoD Phase 3:** Đọc full chapter webtoon + novel; resume từ series detail; prev/next hoạt động.

---

## Phase 4 — Auth cơ bản (doc 3.1 một phần) (4–5 ngày)

**Backend:**
- `POST /auth/login` (email/phone + password)
- `POST /auth/register` (minimal)
- Guest → registered merge (progress/favorites)
- OTP reset password — **defer** (cần SMS provider)

**Web:**
- `/dang-nhap`, `/dang-ky` — form zod + react-hook-form
- Auth guard HOC: actions bị chặn khi guest (follow, comment, library)
- Cookie/httpOnly token hoặc memory + refresh (khớp backend)

**DoD:** Login → library progress sync; guest popup hoạt động đúng doc.

---

## Phase 5 — Thư viện cá nhân (doc 3.4) (4–5 ngày)

**Backend:** `GET/POST/DELETE /library/reading`, `/library/favorites`

**Web:** `/thu-vien` — 4 tab (Đang đọc / Yêu thích / Hoàn thành / Tải về)
- Tab 1–2 trong MVP; tab Tải về → placeholder "Sắp ra mắt" (PWA phase sau)

---

## Phase 6 — Tương tác (doc 3.6) (7–10 ngày)

**Migrations:** `comments`, `comment_reactions`, `series_ratings`, `reports`

**Backend:** CRUD comment theo chapter, profanity filter hook (chuẩn bị CMS 4.6)

**Web:** Comment drawer dưới reader, star rating trên series detail, report dialog

---

## Phase 7 — Tài khoản & cài đặt (doc 3.2) (3–4 ngày)

- `/tai-khoan` — profile edit, đổi mật khẩu, notification toggles
- Reader settings: data-saver, max image width (cookie `dverse-reader-settings`)

---

## Phase 8 — Onboarding + trang thông tin (doc 3.7, 3.8) (2–3 ngày)

- First-visit onboarding slides
- `/dieu-khoan`, `/chinh-sach`, `/faq` — CMS-managed sau này; MVP markdown static

---

## Phase 9 — CMS integration (doc 4.5) (song song phase 5+)

Khi CMS có banner/content block API:
- `GET /app/home` đọc từ DB thay hardcode
- cms-admin build module 4.5 (banner, content block) — **out of scope web** nhưng contract API cần định nghĩa sớm trong `apidto`

---

## Thứ tự triển khai & timeline ước lượng

```mermaid
gantt
  title DVERSE_Web_Roadmap
  dateFormat YYYY-MM-DD
  section Foundation
  Phase0_Scaffold           :p0, 2026-07-07, 4d
  section Backend
  Phase1_AppAPI             :p1, after p0, 7d
  section Web_MVP
  Phase2_Explore            :p2, after p1, 7d
  Phase3_Reader             :p3, after p2, 10d
  section Post_MVP
  Phase4_Auth               :p4, after p3, 5d
  Phase5_Library            :p5, after p4, 5d
  Phase6_Social             :p6, after p5, 10d
  Phase7_Account            :p7, after p6, 4d
  Phase8_Onboarding         :p8, after p7, 3d
```

**Milestone quan trọng:** Kết thúc Phase 3 = **MVP đọc truyện hoàn chỉnh** (guest + UI premium).

---

## Rủi ro & giảm thiểu

| Rủi ro | Giảm thiểu |
|--------|------------|
| Backend chưa có public API | Phase 1 bắt buộc trước Phase 2–3 |
| MinIO URL không public | Signed URL middleware hoặc nginx proxy `/media/*` |
| Scope doc quá rộng | Defer rõ: OAuth Apple, OTP SMS, offline PWA, push, monetization coin |
| Zustand selector infinite loop | Không dùng `?? []` trong selector — dùng `EMPTY_ARRAY` constant (bài học cms-admin) |
| GSAP performance mobile | `ScrollTrigger` chỉ homepage; reader không dùng scroll-jack |

---

## Out of scope (ghi rõ theo doc, làm sau)

- OAuth Google/Apple/Facebook đầy đủ (phase 4 chỉ email/phone)
- OTP khôi phục mật khẩu (cần SMS gateway)
- Tải offline / PWA Serwist
- Push notification
- Coin / ticket unlock thật
- Bình luận nested + TipTap (phase 6 đơn giản trước)
- CMS modules 4.5–4.9 (banner CMS UI — track riêng trên cms-admin)

---

## File then chốt (phase 0–3)

| Layer | Files chính |
|-------|-------------|
| Infra | [`docker-compose.dev.yml`](docker-compose.dev.yml) |
| Backend | `backend/internal/handler/app/*.go`, `backend/internal/router/router.go`, `backend/migrations/000009_*.sql` |
| Web | `web/src/app/(reader)/**`, `web/src/components/reader/**`, `web/src/lib/api/**` |
| Design | `web/src/styles/theme.css`, `web/public/images/logo-dverse.jpeg` (copy từ cms-admin) |
| Reference | TruyenDex `chuong/`, `manga-tile.tsx`, `trang-chu/` (đọc, không copy nguyên) |
