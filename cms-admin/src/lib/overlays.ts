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

/** Auth login — đồng bộ với web */
export const overlayAuthLtr =
  'bg-gradient-to-r from-background from-0% via-background/94 via-[36%] to-transparent to-[52%] dark:from-background/92 dark:via-background/55 dark:via-[45%] dark:to-background/15 dark:to-100%'

export const overlayAuthTop =
  'dark:bg-gradient-to-t dark:from-background/80 dark:via-transparent dark:to-background/25'

export const overlayAuthSeam =
  'bg-gradient-to-l from-transparent from-[38%] via-background/22 via-[62%] to-background/48 to-[100%] dark:from-transparent dark:via-background/15 dark:to-background/40'

export const overlayAuthLightSplit =
  'bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_srgb,var(--background)_96%,transparent)_36%,color-mix(in_srgb,var(--background)_52%,transparent)_48%,transparent_58%)]'
