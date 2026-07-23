/**
 * Token overlay absolute — light mode không dùng `background/xx` (gây loá).
 * Dark mode giữ scrim nền như cũ.
 */

export const overlayImageLtr =
  'bg-gradient-to-r from-black/45 via-black/15 to-transparent dark:from-background/90 dark:via-background/35 dark:to-transparent'

export const overlayImageBottom =
  'bg-gradient-to-t from-black/55 via-black/20 to-transparent dark:from-background/85 dark:via-background/20 dark:to-transparent'

export const overlayCardBottom =
  'bg-gradient-to-t from-black/60 via-black/15 to-transparent dark:from-background/95 dark:via-background/25 dark:to-transparent'

export const overlayCardBottomSoft =
  'bg-gradient-to-t from-black/50 via-black/20 to-transparent dark:from-background/90 dark:via-background/50 dark:to-transparent'

export const overlaySectionLtr =
  'bg-gradient-to-r from-black/55 via-black/30 to-black/5 dark:from-background/88 dark:via-background/42 dark:to-background/20'

export const overlaySectionBottom =
  'bg-gradient-to-t from-black/40 via-black/10 to-transparent dark:from-background/78 dark:via-background/12 dark:to-transparent'

/** Panel nền tối phía sau chữ — light mode trên ảnh sáng. */
export const overlayContentPanel =
  'rounded-xl p-4 ring-1 ring-white/12 backdrop-blur-md sm:p-5 dark:bg-transparent!'

export const overlayAuthLtr =
  'bg-gradient-to-r from-background from-0% via-background/94 via-[36%] to-transparent to-[52%] dark:from-background/92 dark:via-background/55 dark:via-[45%] dark:to-background/15 dark:to-100%'

/** Chỉ dark — light không phủ thêm để ảnh minh họa rõ */
export const overlayAuthTop =
  'dark:bg-gradient-to-t dark:from-background/80 dark:via-transparent dark:to-background/25'

/** Vùng giao form ↔ ảnh — feather + hòa nền giấy (desktop light) */
export const overlayAuthSeam =
  'bg-gradient-to-l from-transparent from-[38%] via-background/22 via-[62%] to-background/48 to-[100%] dark:from-transparent dark:via-background/15 dark:to-background/40'

export const overlayModal =
  'bg-black/40 backdrop-blur-md dark:bg-black/55 dark:backdrop-blur-xl'

/** Menu mobile — light: nền giấy đặc; dark: scrim tối */
export const overlayMobileMenuBackdrop =
  'bg-foreground/15 backdrop-blur-[2px] dark:bg-black/55 dark:backdrop-blur-xl'

export const overlayMobileMenuPanel =
  'bg-background/98 backdrop-blur-xl dark:bg-background/94'

export const overlayModalStrong =
  'bg-black/50 backdrop-blur-lg dark:bg-black/65 dark:backdrop-blur-2xl'

export const overlayHeroDetail =
  'bg-gradient-to-r from-card via-card/95 to-card/70 dark:from-background dark:via-background/90 dark:to-background/60'

export const overlayBadge =
  'bg-card/90 ring-1 ring-border/50 backdrop-blur-sm dark:bg-background/85 dark:ring-border/45'

export const overlayFab =
  'bg-card/95 ring-1 ring-border/60 backdrop-blur-sm dark:bg-background/80 dark:ring-border/60 dark:hover:bg-background'

/** Chữ & icon trên scrim tối — light dùng trắng, dark giữ token nền. */
export const overlayTextPrimary =
  'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] dark:text-foreground dark:drop-shadow-none'

export const overlayTextSecondary =
  'text-white/92 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] dark:text-muted dark:drop-shadow-none'

export const overlayTextMuted =
  'text-white/82 dark:text-muted'

export const overlayIconAccent = 'text-accent-bright dark:text-accent'

export const overlayIconHot = 'text-warm dark:text-icon-hot'

export const overlayBadgeText = 'text-accent dark:text-accent'

export const overlayChapterPill =
  'bg-accent-bright/20 text-accent-bright ring-1 ring-accent-bright/35 dark:bg-accent/15 dark:text-accent dark:ring-accent/25'

export const overlayIconOnScrim = 'text-white/80 dark:text-muted'

export const overlayChip =
  'bg-white/15 text-white/90 ring-1 ring-white/25 dark:bg-foreground/[0.08] dark:text-muted dark:ring-border/40'

export const overlayDotIdle =
  'bg-white/35 hover:bg-white/55 dark:bg-foreground/30 dark:hover:bg-foreground/50'

export const overlayFabIcon = 'text-foreground dark:text-foreground'

/** Scrim nền trang (gradient absolute trên ảnh nền). */
export const pageScrimLightDefault =
  'from-black/[0.04] via-transparent to-black/[0.03]'

export const pageScrimLightReader =
  'from-black/[0.06] via-black/[0.02] to-black/[0.04]'

export const pageScrimLightHome =
  'from-black/[0.05] via-black/[0.02] to-black/[0.04]'
