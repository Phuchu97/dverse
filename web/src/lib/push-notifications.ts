'use client'

import { appApi } from '@/lib/api/app'
import { toast } from '@/components/ui/toast'

const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  senderId: process.env.NEXT_PUBLIC_FIREBASE_SENDER_ID ?? '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? '',
  vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? '',
}

export function isPushConfigured(): boolean {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.projectId &&
      FIREBASE_CONFIG.senderId &&
      FIREBASE_CONFIG.appId &&
      FIREBASE_CONFIG.vapidKey
  )
}

function isSupportedEnv(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    'PushManager' in window
  )
}

let initialized = false

/**
 * Đăng ký FCM: xin quyền (nếu cần), đăng ký service worker, lấy token và gửi
 * lên backend. Gọi sau khi user thật đăng nhập — không tự động với guest.
 *
 * @param promptIfNeeded xin quyền Notification nếu chưa quyết định
 */
export async function initPushNotifications(promptIfNeeded: boolean): Promise<void> {
  if (initialized || !isPushConfigured() || !isSupportedEnv()) return

  let permission = Notification.permission
  if (permission === 'default' && promptIfNeeded) {
    permission = await Notification.requestPermission()
  }
  if (permission !== 'granted') return

  initialized = true
  try {
    const swUrl =
      '/firebase-messaging-sw.js?' +
      new URLSearchParams({
        apiKey: FIREBASE_CONFIG.apiKey,
        projectId: FIREBASE_CONFIG.projectId,
        senderId: FIREBASE_CONFIG.senderId,
        appId: FIREBASE_CONFIG.appId,
      }).toString()
    const registration = await navigator.serviceWorker.register(swUrl)

    const { initializeApp } = await import('firebase/app')
    const { getMessaging, getToken, onMessage } = await import('firebase/messaging')

    const app = initializeApp({
      apiKey: FIREBASE_CONFIG.apiKey,
      projectId: FIREBASE_CONFIG.projectId,
      messagingSenderId: FIREBASE_CONFIG.senderId,
      appId: FIREBASE_CONFIG.appId,
    })
    const messaging = getMessaging(app)

    const token = await getToken(messaging, {
      vapidKey: FIREBASE_CONFIG.vapidKey,
      serviceWorkerRegistration: registration,
    })
    if (token) {
      await appApi.registerDeviceToken(token)
      localStorage.setItem('dverse-fcm-token', token)
    }

    // Foreground: FCM không hiện OS notification — hiển thị toast trong app
    onMessage(messaging, (payload) => {
      const title = payload.notification?.title
      const body = payload.notification?.body
      if (title || body) {
        toast.info([title, body].filter(Boolean).join(' — '))
      }
    })
  } catch {
    initialized = false
  }
}

/** Hủy đăng ký token hiện tại (gọi khi logout). */
export async function teardownPushNotifications(): Promise<void> {
  if (typeof window === 'undefined') return
  const token = localStorage.getItem('dverse-fcm-token')
  if (!token) return
  localStorage.removeItem('dverse-fcm-token')
  try {
    await appApi.unregisterDeviceToken(token)
  } catch {
    // token cleanup is best-effort
  }
}
