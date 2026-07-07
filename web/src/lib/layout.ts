/**
 * Container widths chuẩn hóa theo loại trang:
 * - SITE_SHELL / CONTENT_SHELL / NAV_SHELL: shell chung 1180px — navbar & nội dung căn cùng lề
 * - READER_SHELL: nội dung đọc dạng text (novel reader, legal, FAQ)
 * - FORM_SHELL: trang form hẹp (account)
 */
export const SITE_MAX_WIDTH = 1180

export const SITE_SHELL = 'mx-auto w-full max-w-[1180px] px-4'
export const CONTENT_SHELL = SITE_SHELL
export const NAV_SHELL = SITE_SHELL
export const READER_SHELL = 'mx-auto w-full max-w-2xl px-4'
export const FORM_SHELL = 'mx-auto w-full max-w-lg px-4'

export const SITE_FOOTER_ID = 'site-footer'
