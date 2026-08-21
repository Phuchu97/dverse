import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api/v1'

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

let refreshPromise: Promise<string | null> | null = null

export async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null
  const refreshToken = localStorage.getItem('dverse-refresh-token')
  if (!refreshToken) return null

  if (!refreshPromise) {
    refreshPromise = apiClient
      .post<{ accessToken: string; refreshToken: string }>('/app/auth/refresh', {
        refreshToken,
      })
      .then((res) => {
        setAccessToken(res.data.accessToken)
        localStorage.setItem('dverse-refresh-token', res.data.refreshToken)
        return res.data.accessToken
      })
      .catch(() => {
        setAccessToken(null)
        localStorage.removeItem('dverse-refresh-token')
        return null
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const token = await refreshAccessToken()
      if (token) {
        original.headers.Authorization = `Bearer ${token}`
        return apiClient(original)
      }
    }
    return Promise.reject(error)
  }
)

/**
 * POST "một chiều" sống sót qua pagehide/unmount — dùng cho lần gửi tiến độ
 * cuối khi user rời trang. `navigator.sendBeacon` không gắn được header
 * Authorization mà endpoint lại yêu cầu Bearer, nên phải dùng fetch keepalive.
 *
 * Đánh đổi: bỏ qua interceptor refresh 401 ở trên — mất tối đa vài giây vị trí
 * cuối nếu token vừa hết hạn, còn lại đã có lần gửi định kỳ (qua axios) lo.
 */
export function postKeepalive(path: string, body: unknown): void {
  if (typeof fetch !== 'function') return
  const token = getAccessToken()
  if (!token) return
  void fetch(`${API_URL}${path}`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  }).catch(() => {})
}

export function resolveMediaUrl(url: string | undefined | null): string {
  if (!url) return '/images/logo-dverse.jpeg'
  if (url.startsWith('http')) return url
  const base = API_URL.replace('/api/v1', '')
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}
