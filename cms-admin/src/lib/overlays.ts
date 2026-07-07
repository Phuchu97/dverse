/**
 * Token overlay absolute — light mode không dùng `background/xx` (gây loá).
 */

export const overlayModal =
  'bg-foreground/40 backdrop-blur-sm dark:bg-background/75 dark:backdrop-blur-2xl'

export const overlayPanel =
  'bg-card/90 backdrop-blur-md dark:bg-background/75 dark:backdrop-blur-md'

export const overlayImageScrim =
  'bg-foreground/25 backdrop-blur-[2px] dark:bg-background/45 dark:group-hover:bg-background/35'

export const overlayFloatingBar =
  'bg-card/95 backdrop-blur-lg supports-backdrop-filter:bg-card/80 dark:bg-background/95 dark:supports-backdrop-filter:bg-background/60'

export const overlayHeaderScrolled =
  'after:bg-card/85 after:backdrop-blur-lg dark:after:bg-background/20'

export const pageScrimLight =
  'from-black/[0.04] via-transparent to-black/[0.03]'
