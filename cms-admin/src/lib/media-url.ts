const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

function apiOrigin() {
  return API_URL.replace(/\/api\/v1\/?$/, '')
}

/** Turn backend file paths into browser-loadable URLs. */
export function resolveMediaUrl(url: string | undefined | null): string {
  if (!url) return ''
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:')
  ) {
    return url
  }
  const origin = apiOrigin()
  return url.startsWith('/') ? `${origin}${url}` : `${origin}/${url}`
}
