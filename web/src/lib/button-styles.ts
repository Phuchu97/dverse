import { cn } from './utils'

const motion =
  'transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none'

/** Nút chính — mực đậm trên giấy, không fill cyan */
export const btnPrimary = cn(
  'inline-flex items-center justify-center font-medium',
  motion,
  'rounded-lg bg-btn-primary text-btn-primary-fg hover:bg-btn-primary-hover'
)

export const btnPrimarySm = cn(btnPrimary, 'px-4 py-2 text-sm')
export const btnPrimaryMd = cn(btnPrimary, 'px-5 py-2.5 text-sm')
export const btnPrimaryFull = cn(btnPrimary, 'w-full py-2.5 text-sm')

export const btnPrimaryPill = cn(btnPrimary, 'rounded-full')
export const btnPrimaryPillSm = cn(btnPrimaryPill, 'py-2 px-5 text-xs')
export const btnPrimaryPillMd = cn(btnPrimaryPill, 'py-2 pl-6 pr-2 text-sm')
export const btnPrimaryPillHeader = cn(
  btnPrimaryPill,
  'py-1.5 pl-4 pr-1.5 text-sm'
)

/** Nút phụ — viền giấy, không màu brand */
export const btnSecondary = cn(
  'inline-flex items-center justify-center font-medium',
  motion,
  'rounded-lg bg-btn-secondary text-foreground ring-1 ring-border hover:bg-btn-secondary-hover'
)

export const btnSecondaryFull = cn(btnSecondary, 'w-full py-2.5 text-sm')

/** Chip / tab active */
export const btnTabActive = 'bg-btn-primary text-btn-primary-fg'
export const btnTabInactive = 'text-muted hover:text-foreground'

/** Ghost pill — “Xem tất cả”, link phụ */
export const btnGhostPill = cn(
  'inline-flex items-center gap-1 rounded-full bg-foreground/[0.04] px-3.5 py-1.5 text-xs font-medium ring-1 ring-border/50',
  motion,
  'hover:bg-foreground/[0.07] hover:text-foreground'
)

/** Icon badge trong nút pill (mũi tên) */
export const btnPillIcon =
  'flex h-7 w-7 items-center justify-center rounded-full bg-btn-primary-fg/10 transition-transform duration-300 group-hover:translate-x-0.5'

/** Ô nhập auth — nền giấy mềm, không trắng loá */
export const authField = cn(
  'mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
  'border-border/60 bg-background/70 text-foreground placeholder:text-muted-foreground/80',
  'focus:border-accent/45 focus:bg-background focus:ring-2 focus:ring-accent/10',
  'dark:border-border/45 dark:bg-background/35 dark:focus:bg-background/48'
)

export const authFieldLabel = 'text-sm font-medium text-foreground/88'

/** Trên scrim tối (hero card) — nút sáng, không cyan */
export const btnOnDark = cn(
  btnPrimaryPill,
  'bg-btn-primary-fg text-btn-primary hover:bg-btn-primary-fg/90',
  'dark:bg-btn-primary dark:text-btn-primary-fg dark:hover:bg-btn-primary-hover'
)
