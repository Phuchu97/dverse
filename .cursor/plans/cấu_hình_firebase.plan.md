---
name: Cấu hình hệ thống Mục 9
overview: "Xây đủ 4 phần Cấu hình hệ thống: Thông báo (FCM push + in-app feed, gửi chủ động có chọn audience + rule tự động), Xóa cache, Liên kết dịch vụ, và Cấu hình app — theo pattern sẵn có (contact_settings, metadata CRUD, ScheduleWorker)."
todos:
  - id: migration
    content: "Migration 000020: app_settings, service_links, device_tokens, notifications, campaigns, rules + permissions + models"
    status: completed
  - id: fcm-service
    content: FCM client + NotificationService (SendCampaign, OnNewChapter, OnSeriesCompleted) + config env
    status: completed
  - id: workers-hooks
    content: CampaignWorker + hook ScheduleWorker/publishChapterToLive/series completed
    status: completed
  - id: backend-api
    content: API /cms/system/* (campaigns, rules, cache, service-links, app-settings) + /app/* (device-tokens, notifications, config, service-links)
    status: completed
  - id: cms-ui
    content: "CMS UI /system/*: campaigns composer, rules, cache, service links, app config + sidebar + permissions + i18n"
    status: completed
  - id: web-fcm
    content: "Web: firebase-messaging-sw.js, đăng ký token sau login, foreground toast"
    status: completed
  - id: web-inapp
    content: "Web: bell icon + in-app feed + mark read + maintenance mode + footer service links"
    status: completed
  - id: verify
    content: "Build, migrate, test end-to-end: campaign, rule chapter mới, cache clear, maintenance"
    status: completed
isProject: false
---

# Cấu hình hệ thống (Mục 9 SRS) — Notifications FCM + Cache + Service Links + App Config

## Kiến trúc tổng thể

```mermaid
flowchart TB
    subgraph cms [CMS Admin /system/*]
        NotifUI[Thông báo: soạn + gửi + lịch sử]
        RuleUI[Rule tự động]
        CacheUI[Xóa cache]
        LinksUI[Liên kết dịch vụ]
        AppCfgUI[Cấu hình app]
    end

    subgraph be [Backend Go]
        SysAPI["/cms/system/* handlers"]
        NotifSvc[NotificationService]
        FCMClient[FCM Admin SDK client]
        CampWorker[CampaignWorker - lịch gửi]
        SchedWorker[ScheduleWorker - hook chapter mới]
    end

    subgraph store [Storage]
        PG[(Postgres: campaigns, notifications, rules, device_tokens, app_settings, service_links)]
        RD[(Redis cache:*)]
    end

    subgraph web [Web Next.js]
        SW[firebase-messaging-sw.js]
        Bell[Bell icon + in-app feed]
        TokenReg[Đăng ký FCM token sau login]
    end

    cms --> SysAPI
    SysAPI --> NotifSvc & PG
    CacheUI --> SysAPI --> RD
    NotifSvc --> PG
    NotifSvc --> FCMClient --> FCM[Firebase Cloud Messaging]
    FCM --> SW
    SchedWorker --> NotifSvc
    CampWorker --> NotifSvc
    TokenReg --> SysAPI
    Bell --> SysAPI
```

## Bước 0 — Setup Firebase (thủ công, kèm hướng dẫn)

Firebase chưa có project. Cần:
1. Tạo project tại console.firebase.google.com, thêm Web app → lấy config (apiKey, projectId, messagingSenderId, appId)
2. Cloud Messaging → tạo **VAPID key pair** (Web Push certificates)
3. Service accounts → generate **private key JSON** → lưu `backend/secrets/firebase-service-account.json` (gitignore), mount vào Docker
4. Env mới:
   - Backend: `FIREBASE_CREDENTIALS_PATH`, `FIREBASE_PROJECT_ID` → thêm vào [backend/internal/config/config.go](backend/internal/config/config.go)
   - Web: `NEXT_PUBLIC_FIREBASE_*` (apiKey, projectId, senderId, appId, vapidKey)

FCM degrade gracefully: nếu thiếu credentials → chỉ in-app, log warning, không crash.

## 1. Migration `000020_system_config`

Bảng mới + models trong [backend/internal/models/models.go](backend/internal/models/models.go):

```sql
-- 9.4 singleton (pattern contact_settings, fixed UUID ...0020)
app_settings (id UUID PK, site_name, default_locale, maintenance_mode BOOLEAN,
              maintenance_message TEXT, feature_flags JSONB, updated_at)

-- 9.3
service_links (id UUID PK, category, platform, label, url, icon,
               sort_order INT, is_visible BOOLEAN, created_at, updated_at)

-- 9.1
device_tokens (id UUID PK, user_id FK users, token TEXT, platform,
               last_seen_at, UNIQUE(user_id, token))

notification_campaigns (id UUID PK, title, body, link_url,
    audience_type,           -- 'all' | 'series_followers' | 'registered'
    audience_series_id UUID NULL,
    status,                  -- 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed'
    scheduled_at, sent_at, sent_count INT, created_by FK cms_users, created_at)

notifications (id UUID PK, user_id FK users, type, title, body,
               link_url, payload JSONB, read_at, created_at)
  + INDEX (user_id, created_at DESC), partial INDEX unread

notification_rules (id UUID PK, event_type UNIQUE,  -- 'new_chapter' | 'series_completed'
    enabled BOOLEAN, title_template, body_template, updated_at)
  + seed 2 rules mặc định enabled
```

Permissions (pattern [backend/migrations/000016_layout_management.up.sql](backend/migrations/000016_layout_management.up.sql) dòng 124–147): `system.view`, `system.edit`, `system.cache`, `notification.view`, `notification.send` — gán cho Super Admin + Admin roles.

## 2. Backend — FCM + NotificationService

- `go get firebase.google.com/go/v4`
- File mới `backend/internal/service/fcm.go`: khởi tạo `messaging.Client` từ credentials (nil-safe nếu thiếu env)
- File mới `backend/internal/service/notification.go` — `NotificationService`:
  - `SendCampaign(ctx, campaign)`: resolve audience → insert `notifications` batch (in-app) → lấy `device_tokens` → `SendEachForMulticast` chunk 500 → xóa token lỗi `registration-token-not-registered` → update `sent_count`, `status`
  - `OnNewChapter(ctx, chapter)`: check rule `new_chapter` enabled → followers từ `series_follows` + `user_settings.notify_new_chapter=true` → render template → in-app + push
  - `OnSeriesCompleted(ctx, series)`: tương tự với followers khi status đổi sang completed
- Hook `OnNewChapter` (goroutine) tại 2 điểm publish:
  - [backend/internal/service/schedule_worker.go](backend/internal/service/schedule_worker.go) `tick()` — cần inject NotificationService
  - `publishChapterToLive` trong [backend/internal/handler/cms/chapter_extensions.go](backend/internal/handler/cms/chapter_extensions.go)
- Hook `OnSeriesCompleted` tại handler update series status (cms series handler)
- File mới `backend/internal/service/campaign_worker.go` (pattern ViewFlushWorker, 1 phút): quét campaign `scheduled` đến hạn → `SendCampaign`. Khởi động trong [backend/internal/router/router.go](backend/internal/router/router.go)

## 3. Backend — API endpoints

Handler mới `backend/internal/handler/cms/system.go` + repo `backend/internal/repository/system.go`:

```
# 9.1 Thông báo (CMS)
GET/POST           /cms/system/campaigns          (notification.view / .send)
GET/PATCH/DELETE   /cms/system/campaigns/:id      (draft only cho edit/delete)
POST               /cms/system/campaigns/:id/send (gửi ngay)
GET/PATCH          /cms/system/notification-rules (system.view / .edit)

# 9.2 Cache
POST /cms/system/cache/clear  {scope: all|home|series|metadata|rankings}  (system.cache)
  → InvalidatePattern("cache:"+scope+":*"), scope=all → "cache:*"
  → CHỈ namespace cache:, không đụng session/view keys

# 9.3 Service links
GET/POST/PUT/DELETE /cms/system/service-links     (system.view / .edit)
PUT                 /cms/system/service-links/reorder

# 9.4 App config
GET/PUT /cms/system/app-settings                  (system.view / .edit)
```

App API (web) trong [backend/internal/router/router.go](backend/internal/router/router.go):

```
POST/DELETE /app/device-tokens          (RequireAppAuth)
GET         /app/notifications          (RequireAppAuth, phân trang + unreadCount)
POST        /app/notifications/read     (đánh dấu đọc: ids hoặc all)
GET         /app/service-links          (public — footer web)
GET         /app/config                 (public — maintenance + feature flags)
```

## 4. CMS Admin UI — `/system/*`

Mở rộng `groups.system` trong [cms-admin/src/components/layout/data/sidebar-data.ts](cms-admin/src/components/layout/data/sidebar-data.ts) (pattern submenu metadata/layout) + route guard trong [cms-admin/src/lib/permissions.ts](cms-admin/src/lib/permissions.ts) + i18n [cms-admin/src/locales/vi/sidebar.json](cms-admin/src/locales/vi/sidebar.json):

```
Hệ thống
├── Thông báo           /system/notifications      (campaigns: list + composer dialog)
├── Rule thông báo      /system/notification-rules (toggle + edit template)
├── Xóa cache           /system/cache              (nút theo scope + confirm)
├── Liên kết dịch vụ    /system/service-links      (CRUD table + reorder + visibility)
└── Cấu hình app        /system/app-config         (form: site, maintenance, feature flags)
```

Feature mới `cms-admin/src/features/system/` + API client `cms-admin/src/lib/api/system.ts` + locale `cms-admin/src/locales/vi/system.json`. Composer campaign: title, body, link, audience select (all / followers của series — search select / registered), gửi ngay hoặc datetime picker.

## 5. Web — FCM client + in-app feed

- File mới `web/public/firebase-messaging-sw.js`: `onBackgroundMessage` → `showNotification` (config inject qua query string khi register SW — không hardcode)
- File mới `web/src/lib/firebase.ts` + `web/src/lib/push-notifications.ts`: sau login user thật (không auto-prompt guest) → `Notification.requestPermission()` → register SW → `getToken(vapidKey)` → `POST /app/device-tokens`; `onMessage` foreground → toast
- Bell icon trong header [web/src/components/layout/site-chrome.tsx](web/src/components/layout/site-chrome.tsx): badge unreadCount (poll 60s + refetch on focus), dropdown danh sách, click → mark read + navigate `link_url`
- Maintenance mode: web đọc `GET /app/config` — nếu `maintenance_mode` hiện trang bảo trì

## Ngoài scope (để sau)

- Email channel, segment nâng cao (theo genre/format), analytics delivery rate
- Mobile app native (APNs) — schema device_tokens đã sẵn platform

## Verify

- `go build ./...`, restart backend, migration chạy
- CMS: tạo campaign audience=all gửi ngay → user web thấy bell badge + (nếu đã cấp quyền) OS notification
- Publish chapter của series đang follow → follower nhận thông báo
- Xóa cache từng scope → key Redis `cache:*` bị xóa, session/view keys còn nguyên
- Bật maintenance mode → web hiện trang bảo trì, CMS vẫn vào được
- Service links CRUD → hiện đúng footer web