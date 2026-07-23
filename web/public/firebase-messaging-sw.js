/* global self, importScripts, firebase, clients */
// Firebase Cloud Messaging service worker.
// Config is injected via query string when the SW is registered
// (see src/lib/push-notifications.ts) so no keys are hardcoded here.

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js')

const params = new URL(self.location.href).searchParams

firebase.initializeApp({
  apiKey: params.get('apiKey'),
  projectId: params.get('projectId'),
  messagingSenderId: params.get('senderId'),
  appId: params.get('appId'),
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'DVERSE'
  const body = payload.notification?.body || ''
  const url = payload.data?.url || payload.fcmOptions?.link || '/'

  self.registration.showNotification(title, {
    body,
    icon: '/images/logo-dverse.jpeg',
    data: { url },
  })
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url || '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus()
          if ('navigate' in client) client.navigate(url)
          return
        }
      }
      return clients.openWindow(url)
    })
  )
})
