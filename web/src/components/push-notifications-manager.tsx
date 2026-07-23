'use client'

import { useEffect } from 'react'
import { initPushNotifications } from '@/lib/push-notifications'
import { useIsAuthenticated } from '@/stores/auth-store'

/**
 * Đăng ký FCM push sau khi user thật đăng nhập.
 * - Vừa đăng nhập xong (flag session): xin quyền Notification nếu chưa có.
 * - Các lần sau: chỉ đăng ký lại token khi quyền đã được cấp, không hỏi lại.
 */
export function PushNotificationsManager() {
  const isAuthenticated = useIsAuthenticated()

  useEffect(() => {
    if (!isAuthenticated) return
    const justLoggedIn = sessionStorage.getItem('dverse-just-logged-in') === '1'
    if (justLoggedIn) {
      sessionStorage.removeItem('dverse-just-logged-in')
    }
    void initPushNotifications(justLoggedIn)
  }, [isAuthenticated])

  return null
}
