# DVERSE — Hệ màu (Ink & Paper)

> Ngôn ngữ thiết kế: **editorial ấm, đọc lâu, content-first** — truyện tranh/webtoon là hero, UI là khung giấy mực.

## Design Read

**Reading this as:** nền tảng đọc truyện tranh/webtoon/novel cho fan Việt, ngôn ngữ **mực trên giấy washi** (ấm, không lạnh SaaS), accent **lagoon** từ logo DVERSE (đậm hóa cho UI), điểm **ember** cho “hot/trending” — tránh cyan neon + xám lạnh kiểu template AI.

## Vấn đề palette cũ

| Dấu hiệu “AI slop” | Palette cũ |
|---|---|
| Cyan neon `#40c4d4` | Giống fintech/SaaS, không gắn manga |
| Nền `#eef2f5` lạnh | Đối lập cover art ấm, gây cảm giác “web app” |
| Một màu accent cho mọi thứ | Label, icon, CTA, sao — monotonous |
| `#0c1117` dark blue-black | Giống Vercel/Linear default |

## Ba lớp màu (không trộn vai trò)

### 1. Neutrals — Giấy & Mực

| Token | Light | Dark | Vai trò |
|---|---|---|---|
| `background` | `#f2ede6` | `#141312` | Nền trang — giấy washi / phòng đọc tối |
| `card` | `#faf7f2` | `#1c1b19` | Panel, card |
| `foreground` | `#1c1b19` | `#e8e4dc` | Tiêu đề, body chính |
| `muted` | `#5c5752` | `#a8a29c` | Mô tả, metadata |
| `muted-foreground` | `#6f6a63` | `#8a847c` | Timestamp, placeholder |
| `border` | 12–13% mix ink | 12% mix | Hairline, divider |

**Quy tắc:** Không dùng pure black `#000`. Không dùng xám xanh lạnh cho chữ phụ.
Chữ phụ nhỏ (timestamp, placeholder) phải đạt ≥ 4.5:1 trên `card` — vì vậy
`muted-foreground` light là `#6f6a63`, không dùng `#8c8680` (chỉ ~3:1, gây "bợt").

### 2. Brand — Lagoon (từ logo)

| Token | Light | Dark | Vai trò |
|---|---|---|---|
| `accent` | `#1d6974` | `#52b8c4` | Link, nav active, label, icon phụ |
| `accent-hover` | `#185a63` | `#6ecbd5` | Hover link/button ghost |
| `accent-bright` | `#2896a3` | `#6ecbd5` | CTA chính, overlay trên ảnh tối |
| `accent-muted` | 14% mix | 16% mix | Chip, hover nền nhẹ |
| `on-accent` | `#f5f9f9` | `#0f1314` | Chữ trên nút filled accent |

**Quy tắc:** Light mode accent **đậm** (đọc trên giấy sáng). Dark mode accent **sáng vừa** (đọc trên nền tối). Không dùng cùng độ sáng cho cả hai mode.

### 3. Editorial — Ember (tiết chế)

| Token | Light | Dark | Vai trò |
|---|---|---|---|
| `warm` | `#c2563a` | `#e07a5a` | Icon Flame, badge “hot”, rank #1 nhấn mạnh |
| `warm-muted` | 16% mix | 18% mix | Nền badge hot |

**Quy tắc:** Chỉ dùng ember cho **năng lượng nội dung** (hot, trending, #1). Không thay accent toàn site.

## Icon & chữ — phân vai

| Vai trò | Class / token | Khi nào |
|---|---|---|
| Icon mặc định | `text-muted` | Nav inactive, meta |
| Icon nhấn | `text-accent` | Nav active, link, TrendingUp |
| Icon hot | `text-warm` | Flame, “Đang hot” |
| Tiêu đề | `text-foreground` | H1–H3 |
| Eyebrow | `text-accent` + mono uppercase | Section label |
| Body phụ | `text-muted` | Synopsis, count |
| CTA primary | `bg-btn-primary` + `text-btn-primary-fg` | Đọc ngay, đăng nhập — **mực đậm**, không cyan |
| CTA ghost | `ring-border` + hover nền giấy | Xem tất cả |
| Sao rating | `fill-accent text-accent` | Luôn lagoon, không ember |

## Overlay trên ảnh bìa

- Light: scrim `black/xx`, chữ trắng — **không** `background/xx`
- Dark: scrim `background/xx` hoặc trong suốt
- Icon trên scrim tối: `accent-bright` (light), `accent` (dark)

## Shadow

Shadow tint theo mực ấm (`#453e33`), diffuse rộng, không dùng xám đen Tailwind default:

- Light: `--shadow-tint-weak` 8% / `--shadow-tint` 13% / `--shadow-tint-strong` 20% mix
- Dark: đen thuần 30% / 42% / 55%

## CMS Admin

Cùng neutral ấm; primary/ring trùng lagoon. Dashboard giữ data-dense, không gradient hero.

**Light mode:**
- **Không dùng ảnh nền minh hoạ** (ảnh tông lạnh đè giấy ấm → milky veil, loá). Thay bằng ambient CSS: radial lagoon 6% góc trên phải + radial ember 4% góc dưới trái.
- Card **đặc** (`bg-card`, không blur) — translucency + backdrop-blur chỉ dành cho dark mode.
- Status pill: text đậm (`*-800`) + `ring-1 ring-inset` màu tương ứng 25%; không dùng violet — scheduled/upcoming dùng sky, approved/completed dùng lagoon (primary).

**Dark mode:** giữ ảnh nền minh hoạ (opacity 0.58) + card translucent `bg-card/78 backdrop-blur-md`.

## Checklist anti-AI

- [ ] Không gradient purple/cyan mesh
- [ ] Không accent neon trên nền trắng
- [ ] Không 3 card bằng nhau cùng shadow lớn
- [ ] Cover art không bị phủ lớp trắng mờ (`background/xx`)
- [ ] Ember chỉ ở hot/trending, không lan sang toàn UI

## Tham chiếu cảm hứng (không copy)

- Giấy washi, mực sumi, bìa tankōbon
- Webtoon/Tapas: content-forward, accent tiết chế
- Tránh: Linear cyan, Stripe purple, generic “glass dashboard”
