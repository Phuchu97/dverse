export const PAGE_SEARCH_INPUT_ID = 'page-search-input'

export function focusPageSearchInput() {
  const el = document.getElementById(PAGE_SEARCH_INPUT_ID)
  if (!(el instanceof HTMLInputElement)) return false
  el.focus({ preventScroll: false })
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  return true
}
