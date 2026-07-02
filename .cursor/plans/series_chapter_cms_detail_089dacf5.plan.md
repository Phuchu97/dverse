---
name: Series Chapter CMS Detail
overview: Plan chi tiết triển khai đúng yêu cầu Google Sheet cho Quản lý Series (2.1, 2.2, 2.5, 2.6) và Quản lý Chapter (2.3, 2.4, 3.1–3.7), bắt đầu từ baseline Phase 1 đã có (~70–85%), bổ sung gap API/UI/workflow còn thiếu theo đúng mô tả sheet.
todos:
  - id: s1-series-list
    content: "Sprint S1: Series list đủ filter sheet 2.1 + pagination URL + soft delete confirm + export theo filter + audit lifecycle"
    status: completed
  - id: s2-series-form
    content: "Sprint S2: Series form 6 tabs (Basic/Taxonomy/Media/SEO/License/Rating+Related+Settings) + related API + license_owner migration"
    status: completed
  - id: s3-series-audit
    content: "Sprint S3: Series audit tab + export CSV metadata đầy đủ"
    status: completed
  - id: c1-chapter-list
    content: "Sprint C1: Chapter global list filter đủ 3.1 + DELETE soft + chapter detail route + metadata form"
    status: completed
  - id: c2-upload-format
    content: "Sprint C2: Upload 4 format UI + validation report + WebP + manga horizontal preview + fix text load"
    status: completed
  - id: c3-preview-unlock
    content: "Sprint C3: chapter_preview service + unlock ticket/locked + previewPercent/specialTag UI"
    status: completed
  - id: c4-workflow-schedule
    content: "Sprint C4: Schedule/Unschedule UI + reject dialog + versioning đầy đủ + first_chapter_published_at"
    status: completed
  - id: c5-chapter-reorder
    content: "Sprint C5: Chapter drag-drop reorder trong series + delete confirm"
    status: completed
  - id: c6-chapter-audit
    content: "Sprint C6: Chapter audit logs + series/chapter storage stats UI"
    status: completed
isProject: false
---

# Plan chi tiết — Quản lý Series & Chapter (theo Google Sheet)

Nguồn yêu cầu: [Phân rã chức năng — gid=1364260488](https://docs.google.com/spreadsheets/d/1jstXsdNa_V07mb7a6VFndn_wDpKz8in5B2xXPPYoL7E/edit?gid=1364260488)

**Baseline hiện tại:** Backend mạnh hơn frontend. Series có CRUD + filter API + duplicate/archive/export; form chỉ 4 tab. Chapter có upload ảnh + workflow + schedule worker; thiếu delete, schedule UI, preview enforcement, PDF UI, versioning đầy đủ.

```mermaid
flowchart LR
  subgraph series [Series CMS]
    List[SeriesList_Filters]
    Form[SeriesForm_6Tabs]
    Lifecycle[Archive_Duplicate_Delete]
  end
  subgraph chapter [Chapter CMS]
    GlobalList[GlobalChapterList]
    Editor[ChapterEditor_ByFormat]
    Workflow[Approval_Publish_Schedule]
    Storage[Media_Storage_Quality]
  end
  List --> Form
  GlobalList --> Editor
  Editor --> Workflow
  Editor --> Storage
```

---

## Ma trận đối chiếu Sheet vs Hiện trạng

### A. Quản lý Series (Sheet 2.1, 2.2, 2.5, 2.6)

| Sheet ID | Yêu cầu | Hiện trạng | Cần làm |
|----------|---------|------------|---------|
| **2.1** | Tạo / sửa / xóa (soft + confirm) | API có; UI thiếu delete + confirm | UI delete + confirm dialog |
| **2.1** | Lọc: CP, genre/trope/mood, status, format, ngày tạo/cập nhật | API đủ; UI chỉ search/status/sort/archive | Filter panel đầy đủ + pagination + URL state |
| **2.1** | Status: Ongoing/Completed/Hiatus/**Upcoming** | Thiếu `upcoming` | Thêm status + seed validation |
| **2.1** | Lọc format (Webtoon/Manga/LN/Ebook) | API lọc qua chapter format | UI filter + (optional) `series.default_format` |
| **2.1** | Duplicate metadata | Có | Copy `series_related` khi duplicate |
| **2.1** | Archive | Có | Fix `canAccessCP` trên Archive; audit log |
| **2.2** | Basic: title VN/EN, author, artist, publisher | Partial | Form + Patch: artist, publisher, synopsis EN |
| **2.2** | Thumbnail + Banner upload | Thumb upload; banner URL only | Banner upload |
| **2.2** | Taxonomy: Genre, Trope, Mood | DB + API; **không có UI** | Tab Taxonomy + `taxonomy.ts` client |
| **2.2** | Age rating, content warning | DB có; UI thiếu warning | Multi-select content warning |
| **2.2** | Rating hệ thống + admin | DB có; API/UI thiếu | Tab Rating: `systemRating`, `adminRating` |
| **2.2** | `first_chapter_published_at` | DB có; không set | Set khi publish chapter đầu tiên |
| **2.2** | Related series | Bảng `series_related` + repo; **không API/UI** | `GET/PUT /series/:id/related` + picker |
| **2.2** | License (ngày mua/hết hạn, chủ sở hữu) | DB có `license_*`; thiếu owner | Migration `license_owner` + Tab License |
| **2.5** | SEO slug + meta | Có | Giữ; thêm slug validate lúc Create |
| **2.5** | Comment on/off per series | Patch có; **không toggle UI** | Switch `commentEnabled` |
| **2.5** | Kiểm tra chất lượng media | Thiếu | Validate kích thước ảnh thumb/banner |
| **2.5** | AI summary | Sheet optional | **Defer Phase 2** |
| **2.6** | Export Series + metadata | CSV cơ bản | Export theo filter hiện tại + cột taxonomy/license |
| **2.6** | Audit log Series | API read; chỉ Patch ghi log | Audit mọi mutation + Tab History trên edit |
| **2.6** | Import Excel / Mass publish | Sheet MVP-ish | **Defer Phase 2** |

### B. Quản lý Chapter (Sheet 2.3, 2.4, 3.1–3.7)

| Sheet ID | Yêu cầu | Hiện trạng | Cần làm |
|----------|---------|------------|---------|
| **2.3 / 3.1** | Danh sách chapter toàn cục + theo series | Có 2 route | Bổ sung filter date/format/CP + pagination |
| **2.3** | 4 định dạng: Webtoon, Manga, LN/Text, PDF/EPUB | Webtoon upload OK; LN/PDF backend only | Format picker + editor theo format |
| **2.3** | Sắp xếp chapter drag-drop | Reorder **pages** có; reorder **chapters** thiếu | `PUT /series/:id/chapters/reorder` + UI |
| **2.3** | Sửa title, số thứ tự, ngày publish | Partial | Chapter metadata form đầy đủ |
| **2.3** | Xóa chapter soft delete | Permission seed; **không API** | `DELETE /chapters/:id` + confirm UI |
| **2.3** | Bulk upload zip / bulk edit | Sheet yêu cầu | **Defer Phase 2** (ghi rõ trong plan) |
| **3.2** | Webtoon: drag-drop ảnh dọc, auto sort | Có | Progress per file; fix stale state upload sheet |
| **3.2** | Manga: ảnh ngang | Cùng pipeline | Metadata `readingDirection: horizontal` + preview layout |
| **3.2** | LN: nhập trực tiếp / .txt/.docx / Markdown | Markdown editor; không load content | Load `getTextContent`; import .txt; **docx defer** |
| **3.2** | Ebook: PDF/EPUB | POST files có; không UI | PDF upload UI + download; EPUB basic |
| **3.2** | Auto detect lỗi upload | Warnings partial | Validation report: thiếu page, size, thứ tự |
| **3.2** | Preview giống reader | Scroll ảnh; không limit preview | Preview endpoint áp dụng `previewPagesCount` / `previewPercent` |
| **3.3** | Title VN/EN, chapter #, volume | Create có; UI edit thiếu | Config panel đầy đủ |
| **3.3** | Unlock: Free/WFF/Coin/**Ticket/Locked** | Free/Coin/WFF/VIP UI | Thêm ticket/locked; align enum với sheet |
| **3.3** | Preview pages (ảnh) / % (LN) | DB + PATCH; UI thiếu % | `previewPercent` + special tag picker |
| **3.3** | Special tag: VIP/Bonus/Event/Finale | DB có `special_tag` | Select UI |
| **3.4** | Publish / Schedule / Unpublish / Re-publish | Schedule API + worker; **không UI** | Schedule dialog + unschedule |
| **3.4** | Push notification on publish | Sheet có | **Defer** (chờ notification module) |
| **3.5** | Workflow Draft→Pending→Approved→Published | Có + validate | Block edit khi published (trừ admin) |
| **3.5** | Reject kèm lý do | API có; UI hardcode | Reject dialog nhập reason |
| **3.5** | Lịch sử duyệt (ai, khi nào, lý do) | API + timeline partial | Resolve actor name; show trên global list |
| **3.6** | Quản lý file, xóa/thay thế | Delete page có | Replace page; storage per series |
| **3.6** | Storage theo series/CP | CP storage có | `GET /series/:id/storage-stats` |
| **3.6** | Tối ưu ảnh khi upload | Resize width 2000 JPEG | Thêm WebP output theo plan gốc |
| **3.7** | Export Excel chapter | Sheet có | **Defer Phase 2** |
| **3.7** | Audit log chapter | Thiếu | `audit_logs` entity `chapter` + UI |
| **3.7** | Mass update unlock | Sheet có | **Defer Phase 2** |
| **2.4** | Versioning chapter | Write stub only | Snapshot đầy đủ (pages+text); list versions |

---

## Kiến trúc mục tiêu

Tách logic khỏi handler dần (theo plan gốc), không copy Komga:

```
backend/internal/service/
  series_service.go      # validate slug, audit, license, related
  chapter_service.go     # metadata, delete, reorder chapters, edit lock
  chapter_upload.go      # (đã có) mở rộng WebP + validation report
  chapter_workflow.go    # (đã có) + pre-submit validation
  chapter_preview.go     # NEW: apply preview limits

cms-admin/src/features/
  series/
    components/series-list-table.tsx    # filters URL + pagination + bulk
    components/series-form-tabs.tsx     # 6 tabs
    components/series-related-picker.tsx
    components/series-audit-panel.tsx
    series-create-dialog.tsx
  chapters/
    components/chapter-metadata-form.tsx
    components/chapter-schedule-dialog.tsx
    components/chapter-reject-dialog.tsx
    components/chapter-format-upload.tsx  # webtoon|manga|text|ebook
    components/chapter-version-history.tsx
    chapter-detail.tsx                  # route /chapters/:id
```

---

## Phase 1 — Series (ưu tiên sheet 2.1 + 2.2)

### Sprint S1: List & lifecycle (Sheet 2.1)

**Backend** — [`backend/internal/handler/cms/series.go`](backend/internal/handler/cms/series.go), [`extensions.go`](backend/internal/handler/cms/extensions.go):
- Thêm `upcoming` vào allowed status
- Fix `Archive`: kiểm tra `canAccessCP` như các handler khác
- `GET /series/export`: nhận cùng body filter như `POST /series/list`
- Ghi `audit_logs` cho Create, Update, Delete, Archive, Duplicate
- `GET /series/:id/summary` (seriesCount tương đương: chapterCount, publishedCount, storageKb)

**Frontend** — [`cms-admin/src/features/series/`](cms-admin/src/features/series/):
- Refactor list dùng `nuqs` hoặc search params (pattern [`users-table.tsx`](cms-admin/src/features/users/components/users-table.tsx)): `search`, `cpId`, `status`, `genreIds`, `format`, `dateFrom`, `dateTo`, `isArchived`, `page`, `perPage`, `sort`
- Filter panel: CP select, genre multi-select, format, date range
- Pagination + hiển thị `total`
- Soft delete: `AlertDialog` + `seriesApi.delete`
- `series-create-dialog.tsx`: chọn CP, nhập title, không auto `cps[0]`
- Cột bảng: CP name, status, genres (badge), license expiry warning, updatedAt

**DoD 2.1:** Admin/CP Editor lọc đủ tiêu chí sheet; xóa có confirm; duplicate/archive hoạt động; export theo filter.

### Sprint S2: Metadata form 6 tabs (Sheet 2.2 + 2.5)

**Backend**:
- Mở rộng `PATCH /series/:id` field map: `publisher`, `synopsisEn`, `artist`, `contentWarning`, `licenseStartAt`, `licenseEndAt`, `licenseOwner`, `systemRating`, `adminRating`, `commentEnabled`
- Slug unique khi Create
- `GET /series/:id/related` + `PUT /series/:id/related` → `SyncSeriesRelated` ([`extra.go`](backend/internal/repository/extra.go))
- `GetSeries`: load `relatedSeriesIds`
- Migration `000004_series_license_owner.up.sql`: `license_owner VARCHAR(255)` (nếu chưa có)

**Frontend**:
- Tab **Basic**: title VN/EN, author, artist, publisher, synopsis VN/EN, slug, status (gồm Upcoming)
- Tab **Taxonomy**: multi-select genre/trope/mood — client mới [`cms-admin/src/lib/api/taxonomy.ts`](cms-admin/src/lib/api/taxonomy.ts)
- Tab **Media**: thumbnail + banner upload qua [`uploadsApi`](cms-admin/src/lib/api/uploads.ts)
- Tab **SEO**: slug preview URL, meta description (đã có — polish)
- Tab **License**: start/end date, owner; badge cảnh báo hết hạn trên list
- Tab **Rating & Safety**: age rating, content warnings (violence/sexual/gore), system/admin rating
- Tab **Related**: search series + add/remove related
- Tab **Settings**: `commentEnabled` toggle
- Fix bug Patch taxonomy: gửi `[]` để clear genre/trope/mood

**DoD 2.2:** Form đủ field sheet; taxonomy + related lưu được; license hiển thị cảnh báo.

### Sprint S3: Audit & export nâng cao (Sheet 2.6)

**Backend**:
- Export CSV cột: id, title, slug, status, cpName, genres, licenseEnd, archived, createdAt, updatedAt

**Frontend**:
- Tab **History** trên `/series/:id/edit`: `seriesApi.auditLogs` timeline
- Export dùng filter hiện tại

**Defer:** Import Excel, mass publish/unpublish, AI summary.

---

## Phase 2 — Chapter (ưu tiên sheet 3.1–3.6 + 2.4)

### Sprint C1: Global list & metadata (Sheet 3.1, 3.3)

**Backend** — [`chapter_extensions.go`](backend/internal/handler/cms/chapter_extensions.go):
- `DELETE /chapters/:id` soft delete + audit
- `PUT /series/:id/chapters/reorder` (chapter IDs order)
- Mở rộng PATCH: `titleEn`, `chapterNumber`, `volumeNumber`, `format`, `publishedAt` (read-only nếu published)
- `GET /series/:id/storage-stats`
- List preload: `pageCount` subquery (không load full pages)

**Frontend** — [`global-chapters.tsx`](cms-admin/src/features/chapters/global-chapters.tsx):
- Filter đầy đủ: series, CP, statuses[], format, dateFrom/To, pagination
- Route mới `/chapters/$chapterId` — `chapter-detail.tsx` hub
- `chapter-metadata-form.tsx`: title VN/EN, chapter #, volume, format selector (webtoon/manga/light_novel/ebook)

**DoD 3.1:** Global list lọc đủ sheet; có trang detail chapter.

### Sprint C2: Upload theo format (Sheet 3.2, 3.6)

**Backend** — [`chapter_upload.go`](backend/internal/service/chapter_upload.go):
- Output WebP (giữ JPEG fallback)
- `UploadValidationReport`: `{ errors[], warnings[], pageCount, totalSizeKb }`
- `chapter_service.go`: block upload/edit pages nếu `status in (published, scheduled)` trừ role Admin

**Frontend** — `chapter-format-upload.tsx`:
- **Webtoon**: upload sheet hiện tại + per-file progress bar
- **Manga**: cùng upload; preview panel horizontal swipe (CSS scroll-snap)
- **Light novel**: load `getTextContent` on mount; markdown editor + word count; upload `.txt`
- **Ebook**: PDF/EPUB upload + link download
- Fix `ChapterUploadSheet`: reset `pages` khi `chapter.id` đổi
- Replace page: upload lại vị trí hoặc chọn file thay thế

**DoD 3.2:** 4 format có UI riêng; validation report hiển thị sau upload.

### Sprint C3: Preview & unlock config (Sheet 3.3, 3.2 preview)

**Backend** — NEW `chapter_preview.go`:
- `GET /chapters/:id/preview`: webtoon/manga → chỉ `previewPagesCount` trang đầu; LN → truncate theo `previewPercent`; ebook → metadata only

**Frontend** — [`chapter-unlock-form.tsx`](cms-admin/src/features/chapters/components/chapter-unlock-form.tsx):
- Unlock types: free, wff, coin, ticket, locked
- `previewPagesCount`, `previewPercent`, `specialTag` (VIP/Bonus/Event/Finale)
- Preview panel gọi `/preview` thay vì full chapter

**DoD 3.3:** Unlock config đủ sheet; preview phản ánh config.

### Sprint C4: Workflow, schedule, versioning (Sheet 2.4, 3.4, 3.5)

**Backend** — [`chapter_workflow.go`](backend/internal/service/chapter_workflow.go):
- `ValidateBeforeSubmit`: ít nhất 1 page (webtoon/manga) hoặc text content (LN)
- `hidden → published` re-publish transition
- Version snapshot: include pages + text + file metadata; auto-increment `version_no`
- `GET /chapters/:id/versions` list
- On first publish: set `series.first_chapter_published_at`
- Schedule worker: đã có — thêm notification hook stub (no-op)

**Frontend**:
- `chapter-schedule-dialog.tsx`: datetime picker → `chaptersApi.schedule`
- Unschedule button (→ approved)
- `chapter-reject-dialog.tsx`: nhập reason tùy chỉnh
- Workflow buttons theo state diagram sheet; badge đủ 6 status
- `chapter-version-history.tsx`: list versions (read-only Phase 1)
- `chapter-approval-timeline.tsx`: show trên detail + global list drawer

**DoD 2.4/3.4/3.5:** Schedule UI + auto-publish; reject có lý do; versioning có history; unpublish/re-publish.

### Sprint C5: Chapter reorder & delete (Sheet 2.3)

**Frontend** — series chapters page:
- Drag-drop reorder chapter numbers (`@dnd-kit` list chapters)
- Soft delete chapter + confirm
- Edit `chapterNumber` / `volumeNumber` inline hoặc trong metadata form

**DoD 2.3:** Sắp xếp chapter + xóa soft delete hoạt động.

### Sprint C6: Audit & storage (Sheet 3.6, 3.7 partial)

**Backend**:
- `audit_logs` cho chapter patch/upload/delete/workflow
- `GET /chapters/:id/audit-logs` (hoặc dùng generic audit by entity)

**Frontend**:
- Storage widget trên chapter detail + series edit sidebar
- Tab audit trên chapter detail

**Defer 3.7:** Export Excel chapter, import metadata, mass unlock update.

---

## Migrations bổ sung

| File | Nội dung |
|------|----------|
| `000004_series_license_owner.up.sql` | `license_owner VARCHAR(255)` trên `series` |
| `000005_chapter_reading_meta.up.sql` (optional) | `reading_direction VARCHAR(10)` default `vertical` cho manga vs webtoon |
| Không cần migration `hidden` | `chapters.status` là VARCHAR, đã dùng |

---

## Thứ tự triển khai đề xuất

```mermaid
gantt
  title Series_and_Chapter_CMS
  dateFormat YYYY-MM-DD
  section Series
  S1_List_Lifecycle     :s1, 2026-04-01, 5d
  S2_Metadata_6Tabs     :s2, after s1, 7d
  S3_Audit_Export       :s3, after s2, 3d
  section Chapter
  C1_List_Metadata      :c1, after s1, 5d
  C2_Upload_ByFormat    :c2, after c1, 7d
  C3_Preview_Unlock     :c3, after c2, 4d
  C4_Workflow_Schedule  :c4, after c3, 5d
  C5_Reorder_Delete     :c5, after c4, 3d
  C6_Audit_Storage      :c6, after c5, 3d
```

Song song có thể: **S1 + C1** (list/filter), sau đó **S2** rồi **C2–C4**.

---

## Definition of Done (đúng sheet)

| Module | Hoàn thành khi |
|--------|----------------|
| **Series 2.1** | Lọc CP/genre/format/date; pagination; delete confirm; duplicate/archive |
| **Series 2.2** | Form 6 nhóm field sheet; taxonomy + related + license + ratings + warnings |
| **Series 2.5–2.6** | SEO + comment toggle; export có filter; audit log xem được |
| **Chapter 3.1** | Global list filter đủ; status badges đầy đủ |
| **Chapter 3.2** | Upload 4 format; validation report; preview giống reader (giới hạn preview) |
| **Chapter 3.3** | Unlock đủ 5 loại; preview pages/%; special tags |
| **Chapter 3.4–3.5** | Schedule UI + worker; workflow + reject reason + timeline |
| **Chapter 3.6** | Storage stats; replace/delete file; nén ảnh |

## Out of scope (giữ đúng sheet defer)

- Bulk upload zip, bulk edit chapter, import/export Excel
- Push notification khi publish
- AI chapter summary
- Mass action series (publish hàng loạt)
- Reader engine end-user

---

## File then chốt cần sửa nhiều nhất

| File | Thay đổi chính |
|------|----------------|
| [`backend/internal/handler/cms/series.go`](backend/internal/handler/cms/series.go) | Status upcoming, audit, export filter |
| [`backend/internal/handler/cms/extensions.go`](backend/internal/handler/cms/extensions.go) | Related API, Patch fields, license |
| [`backend/internal/handler/cms/chapter_extensions.go`](backend/internal/handler/cms/chapter_extensions.go) | Delete, preview service, versions API |
| [`backend/internal/service/chapter_preview.go`](backend/internal/service/chapter_preview.go) | NEW |
| [`backend/internal/service/series_service.go`](backend/internal/service/series_service.go) | NEW — validate + audit delegate |
| [`cms-admin/src/features/series/index.tsx`](cms-admin/src/features/series/index.tsx) | Full filter + pagination + delete |
| [`cms-admin/src/features/series/components/series-form-tabs.tsx`](cms-admin/src/features/series/components/series-form-tabs.tsx) | 6 tabs đầy đủ |
| [`cms-admin/src/features/chapters/global-chapters.tsx`](cms-admin/src/features/chapters/global-chapters.tsx) | Filters + chapter detail link |
| NEW `chapter-detail.tsx`, `chapter-schedule-dialog.tsx`, `chapter-format-upload.tsx` | Hub chapter theo sheet |
