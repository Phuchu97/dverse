---
name: DVERSE Web Upgrade v2
overview: "Nâng cấp web end-user sau MVP: comment đầy đủ, auth premium + OAuth, reader chapter navigation, và các tính năng còn thiếu theo tài liệu giải pháp (doc 3.1–3.8)."
todos:
  - id: u1-reader-nav
    content: "U1: Reader chapter navigation — bottom bar, chapter picker, prev/next, link về series"
    status: completed
  - id: u2-auth-premium
    content: "U2: Auth UI premium + OAuth Google/Facebook (+ Apple defer), quên mật khẩu stub"
    status: completed
  - id: u3-comments
    content: "U3: Comment system đầy đủ — list, reply, reaction, sort, profanity, report"
    status: completed
  - id: u4-explore
    content: "U4: Khám phá nâng cao — banner CMS, xếp hạng, search history, series detail đủ field"
    status: completed
  - id: u5-library
    content: "U5: Thư viện hoàn chỉnh — tab Hoàn thành, tiến độ, auto-chuyển tab"
    status: completed
  - id: u6-reader-advanced
    content: "U6: Reader nâng cao — progress bar, reading mode, bookmark, novel settings"
    status: completed
  - id: u7-social-follow
    content: "U7: Theo dõi series, report dialog, rating UX hoàn chỉnh"
    status: completed
  - id: u8-account-onboarding
    content: "U8: Account đầy đủ doc 3.2 + onboarding cá nhân hóa doc 3.7"
    status: completed
  - id: u9-monetization-pwa
    content: "U9 (defer): Coin unlock, offline PWA, push notification"
    status: cancelled
isProject: false
---

# Plan: DVERSE Web Upgrade v2

## Bối cảnh

MVP web ([plan v1](dverse_web_end-user_8b3aee95.plan.md)) đã có: homepage, search, series detail, reader cơ bản, auth email, thư viện 2 tab, comment drawer tối giản, rating, page backgrounds.

**Nguồn nghiệp vụ:** [Dverse_Tài liệu giải pháp](https://docs.google.com/document/d/1wGv5hKZZhzsForG5IIJWDqq7E8zRRUNJVAOWol8f0JY/edit) — nhóm 3.1–3.8.

**Tham chiếu UX:** TruyenDex [`chapter-control-bar.tsx`](file:///Users/imacdolphin/Desktop/truyendex/src/components/nettrom/chuong/chapter-control-bar.tsx), CMS auth [`auth-split-shell.tsx`](cms-admin/src/features/auth/components/auth-split-shell.tsx).

---

## Gap analysis — Hiện trạng vs Doc

| Nhóm doc | Đã có (MVP) | Còn thiếu / cần nâng cấp |
|----------|-------------|---------------------------|
| **3.1 Auth** | Email login/register, guest auto, guest merge | UI đơn giản; **OAuth Google/Facebook/Apple**; login SĐT; **OTP quên mật khẩu**; hoàn thiện hồ sơ sau OAuth |
| **3.2 Account** | Profile nickname/bio, đổi MK stub | Avatar upload, ngày sinh/giới tính, **notification toggles** persist, cài đặt tải WiFi/data |
| **3.3 Explore** | Home blocks hardcode, search debounce, series detail cơ bản | **Banner CMS**, bảng xếp hạng, **search history**, badge "Mới", related series, genre pills, **theo dõi trên homepage** |
| **3.4 Library** | Tab Đang đọc + Yêu thích | Tab **Hoàn thành**, **Tải về/PWA**, tiến độ %/trang trên card, auto chuyển tab khi đọc hết |
| **3.5 Reader** | Vertical scroll, prev/next top bar, keyboard, preview | **Chapter picker/pagination** (bottom bar), link về danh sách chapter, **progress X/Y**, zoom, bookmark, horizontal mode, novel font/theme |
| **3.6 Social** | Comment drawer flat, star rating, API reports | **Reply nested**, reactions, sort, profanity filter UX, **report dialog**, **theo dõi series** (≠ yêu thích) |
| **3.7 Onboarding** | 3 slides generic | Slides theo doc, **chọn thể loại/tác giả**, chỉ hiện lần đăng nhập đầu |
| **3.8 Info** | Static markdown | CMS-managed sau (giữ static MVP+) |

```mermaid
flowchart LR
  subgraph done [MVP Done]
    A[Home/Search/Series]
    B[Reader basic]
    C[Auth email]
  end
  subgraph priority [Ưu tiên user]
    D[Chapter nav]
    E[Auth OAuth UI]
    F[Comments full]
  end
  subgraph next [Phase tiếp]
    G[Explore CMS]
    H[Library complete]
    I[Reader advanced]
  end
  done --> priority --> next
```

---

## Ưu tiên triển khai (theo yêu cầu)

### U1 — Reader: Chapter navigation & pagination (5–7 ngày) ⭐

**Vấn đề:** Hiện chỉ có nút Trước/Sau trên top bar; thiếu chọn chapter nhanh như TruyenDex.

**Mục tiêu:** Khi vào `/chuong/[id]`, user di chuyển chapter mượt mà.

**Web — tham chiếu TruyenDex `ChapterControlBar`:**

```
┌─────────────────────────────────────────────────┐
│  [↑] [≡ list]  [←] [ Ch.12 ▼ picker ] [→] [⚙]  │  ← fixed bottom bar
└─────────────────────────────────────────────────┘
```

| Component | Mô tả |
|-----------|--------|
| `ChapterBottomBar` | Fixed bottom, auto-hide khi scroll down (reuse `useScrollDirection`) |
| `ChapterPicker` | Select/combobox tất cả chapter published, label `Ch.{n}` + title |
| `ChapterNavButtons` | Prev/Next disabled state rõ ràng |
| `GoToSeriesButton` | Link `/truyen/[slug]#chapters` |
| `ScrollToTop` | Nút lên đầu chapter |

**Files:**

- `web/src/components/reader/chapter-bottom-bar.tsx` (mới)
- `web/src/components/reader/chapter-picker.tsx` (mới)
- Refactor `chapter-reader-view.tsx` — dùng `useRouter().push` thay `window.location`
- Top bar giữ title; bottom bar là navigation chính (mobile-first)

**Backend:** Không cần API mới — dùng `GET /series/:slug` chapters list (đã có).

**DoD:** Chọn chapter từ dropdown → chuyển URL; prev/next + keyboard; bottom bar ẩn/hiện khi scroll.

---

### U2 — Auth UI premium + OAuth (8–12 ngày) ⭐

**Vấn đề:** `/dang-nhap` chỉ form email/password, chưa social login, chưa layout premium.

**Web UI — tham chiếu cms-admin `AuthSplitShell`:**

```
┌──────────────────┬──────────────────┐
│  Logo DVERSE     │                  │
│  Email           │   Illustration   │
│  Password        │   + bg auth      │
│  [Đăng nhập]     │                  │
│  ── hoặc ──      │                  │
│  [G Google]      │                  │
│  [f Facebook]    │                  │
│  Quên mật khẩu?  │                  │
└──────────────────┴──────────────────┘
```

| Task | Chi tiết |
|------|----------|
| Layout | `AuthSplitShell` cho `/dang-nhap`, `/dang-ky`, `/quen-mat-khau` |
| Social buttons | Google + Facebook (Apple **phase 2** — cần Apple Developer) |
| Phone login tab | Toggle Email / SĐT (doc 3.1) |
| Forgot password | UI + stub "OTP sắp ra mắt" hoặc email link phase sau |
| Guest CTA | "Đọc thử không cần đăng ký" |

**Backend — API mới:**

```
POST /api/v1/app/auth/oauth/google     # body: idToken
POST /api/v1/app/auth/oauth/facebook   # body: accessToken
GET  /api/v1/app/auth/oauth/url/:provider  # optional redirect flow
```

| Layer | Work |
|-------|------|
| Migration `000011_oauth` | `oauth_providers` table hoặc dùng cột `google_id`, `apple_id` sẵn có + thêm `facebook_id` |
| Handler | Verify token với Google/Facebook API, find-or-create user, merge guest |
| Config | `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID`, secrets trong `.env` |

**Web OAuth flow (recommended):**

- Next.js route `web/src/app/api/auth/[provider]/callback/route.ts` (BFF) hoặc
- Client SDK (`@react-oauth/google`, Facebook JS SDK) → gửi token lên backend

**DoD:** Login Google/Facebook tạo session; guest merge; UI split layout + illustration.

---

### U3 — Comment system đầy đủ (7–10 ngày) ⭐

**Vấn đề:** Comment drawer MVP — flat list, không reply/reaction/sort/report.

**Doc 3.6 yêu cầu:**

- Avatar, nickname, thời gian
- Sắp xếp mới nhất (default)
- Lọc từ cấm
- Reply (nested)
- Reaction like
- Báo cáo comment

**Backend — đã có cơ bản, cần bổ sung:**

| API | Status | Cần làm |
|-----|--------|---------|
| `GET/POST comments` | ✅ | Enrich response: user avatar, reactionCount, nested replies |
| `PATCH/DELETE comment` | ✅ | UI edit/delete own comment |
| `POST/DELETE reactions` | ✅ | UI heart/like button |
| Profanity filter | ❌ | Hook gọi CMS word filter (4.6) hoặc local list phase 1 |
| Pagination | ✅ | Infinite scroll `offset/limit` |

**Web components:**

```
CommentPanel (drawer hoặc section dưới reader)
├── CommentSortBar (Mới nhất / Cũ nhất)
├── CommentList (virtualized nếu >100)
│   └── CommentItem
│       ├── Avatar + meta
│       ├── Content
│       ├── ReactionBar
│       ├── ReplyButton → inline ReplyForm
│       └── CommentReplies (1 level nested)
├── CommentComposer (sticky bottom)
└── ReportCommentDialog
```

**Files chính:**

- `web/src/components/social/comment-panel.tsx`
- `web/src/components/social/comment-item.tsx`
- `web/src/components/social/report-dialog.tsx`
- `backend/internal/service/profanity.go` (stub → CMS integration)

**DoD:** Post/reply/react/delete; profanity error message; report gửi API; guest gate giữ nguyên.

---

## Phase tiếp theo — Tính năng doc còn lại

### U4 — Khám phá & Hiển thị nâng cao (doc 3.3) (7–10 ngày)

| Feature | Backend | Web |
|---------|---------|-----|
| Banner carousel | `GET /app/home` đọc từ CMS banners (phase 9 plan) | `HeroBanner` clickable |
| Bảng xếp hạng | `GET /app/rankings?type=views\|rating\|new` | `/bang-xep-hang` |
| Search history | API có `search_history` | LocalStorage fallback + sync logged-in |
| Series detail đủ field | Enrich `GET /series/:slug` | Genre/trope pills, related series, badge "Mới" (<7 ngày) |
| Series đang theo dõi (homepage block) | `GET /app/following` | Block trên home khi logged-in |

---

### U5 — Thư viện hoàn chỉnh (doc 3.4) (5–7 ngày)

| Tab | Hiện trạng | Cần làm |
|-----|------------|---------|
| Đang đọc | List cơ bản | Hiển thị **chapter + % tiến độ**, resume đúng trang |
| Yêu thích | ✅ | Badge "Mới" chapter chưa đọc |
| Hoàn thành | Placeholder | Logic: đọc hết chapters → auto move |
| Tải về | Placeholder | Giữ "Sắp ra mắt" đến U9 PWA |

**Backend:** `GET /library/completed`, auto-flag khi progress = 100%.

---

### U6 — Reader nâng cao (doc 3.5) (10–14 ngày)

| Feature | Priority | Notes |
|---------|----------|-------|
| Progress bar "Trang X / Y" | High | Track page visible via IntersectionObserver |
| End-of-chapter CTA | High | "Chapter tiếp theo" card cuối trang |
| Reading mode toggle | Medium | Vertical (default) / horizontal swipe |
| Zoom pinch | Medium | `react-zoom-pan-pinch` hoặc CSS |
| Bookmark per page | Low | API mới hoặc extend reading_progress |
| Novel: font family, theme | Medium | Cookie `dverse-reader-settings` |
| Novel: highlight/notes | Low | Defer — cần migration riêng |
| Data saver | Medium | Lower quality / smaller max-width preset |

---

### U7 — Social & Follow (doc 3.6 phần còn lại) (5–7 ngày)

| Feature | Khác biệt |
|---------|-----------|
| **Theo dõi series** | Push notification khi chapter mới — khác **Yêu thích** (doc tách 2 khái niệm) |
| Report dialog | Form: loại vi phạm + mô tả 500 ký tự — UI trên series/chapter/comment |
| Rating UX | Confirm toast, hiển thị avg + count, cho phép đổi rating |

**Backend:** Migration `series_follows` (user_id, series_id) nếu tách khỏi favorites.

---

### U8 — Account & Onboarding (doc 3.2, 3.7) (5–7 ngày)

**Account:**

- Avatar upload → MinIO qua `POST /app/account/avatar`
- Fields: ngày sinh, giới tính, SĐT
- Notification toggles → `user_settings` table
- Reader settings sync cookie ↔ account

**Onboarding (sau login lần đầu):**

- 4 slides theo doc: Tìm kiếm / Đọc & bookmark / Theo dõi / Thư viện
- Step chọn 3+ thể loại yêu thích → feed cá nhân hóa (optional API)

---

### U9 — Defer (Out of scope v2 ngắn hạn)

Theo doc + plan v1:

- Coin / ticket unlock thật
- OTP SMS quên mật khẩu (cần SMS gateway)
- Apple Sign-In (cần Apple Developer Program)
- PWA offline / Serwist
- Push notification (FCM/APNs)
- TipTap rich comment editor
- CMS modules 4.5–4.9 (track riêng cms-admin)

---

## Timeline đề xuất

```mermaid
gantt
  title DVERSE Web Upgrade v2
  dateFormat YYYY-MM-DD
  section User Priority
  U1_ReaderNav          :u1, 2026-07-14, 7d
  U2_AuthOAuth          :u2, 2026-07-14, 12d
  U3_Comments           :u3, after u1, 10d
  section Doc Complete
  U4_Explore            :u4, after u3, 10d
  U5_Library            :u5, after u4, 7d
  U6_ReaderAdvanced     :u6, after u1, 14d
  U7_SocialFollow       :u7, after u3, 7d
  U8_AccountOnboard     :u8, after u2, 7d
  section Later
  U9_MonetizationPWA    :u9, after u8, 21d
```

**Milestone 1 (2–3 tuần):** U1 + U2 + U3 — reader navigation, auth đẹp + OAuth, comment đầy đủ.

**Milestone 2 (4–6 tuần):** U4–U8 — bám doc 3.1–3.8.

---

## Rủi ro & giảm thiểu

| Rủi ro | Giảm thiểu |
|--------|------------|
| OAuth config phức tạp | Bắt đầu Google only; Facebook sau; Apple defer |
| Comment nested phức tạp | Giới hạn **1 cấp reply** (doc không yêu cầu deep nest) |
| Follow vs Favorite trùng | Tách bảng `series_follows` vs `user_favorites`, UI label rõ |
| CMS banner chưa có | U4 block banner: hardcode fallback đến khi CMS 4.5 ready |
| Profanity filter | Stub local list → wire CMS 4.6 sau |

---

## File then chốt (U1–U3)

| Layer | Files |
|-------|-------|
| Reader nav | `web/src/components/reader/chapter-bottom-bar.tsx`, `chapter-picker.tsx` |
| Auth | `web/src/components/auth/auth-split-shell.tsx`, `web/src/app/quen-mat-khau/` |
| OAuth BE | `backend/internal/handler/app/oauth.go`, `backend/migrations/000011_oauth.up.sql` |
| Comments | `web/src/components/social/comment-*.tsx`, `backend/internal/service/profanity.go` |
| Config | `.env.example` thêm `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID` |

---

## Thứ tự khuyến nghị bắt đầu code

1. **U1 Reader navigation** — impact cao, không phụ thuộc backend mới
2. **U3 Comments** — backend sẵn 80%, chủ yếu UI
3. **U2 Auth OAuth** — cần config external + backend oauth handler
4. U4 → U5 → U7 → U6 → U8 → U9
