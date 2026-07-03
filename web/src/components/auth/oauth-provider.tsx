'use client'

import Script from 'next/script'
import { useCallback } from 'react'

const FB_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (cfg: {
        client_id: string
        callback: (r: { credential: string }) => void
      }) => void
      prompt: (momentListener?: (n: { isNotDisplayed: () => boolean }) => void) => void
    }
  }
}

export function useOAuthLogin() {
  const loginGoogle = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!GOOGLE_CLIENT_ID) {
        reject(new Error('Google OAuth chưa được cấu hình'))
        return
      }

      const google = (window as unknown as { google?: GoogleAccounts }).google
      if (!google?.accounts?.id) {
        reject(new Error('Google SDK chưa tải'))
        return
      }

      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) resolve(response.credential)
          else reject(new Error('Không nhận được token Google'))
        },
      })
      google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
          reject(new Error('Không thể hiển thị đăng nhập Google'))
        }
      })
    })
  }, [])

  const loginFacebook = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!FB_APP_ID) {
        reject(new Error('Facebook OAuth chưa được cấu hình'))
        return
      }

      const FB = (window as unknown as {
        FB?: {
          login: (
            cb: (r: { authResponse?: { accessToken: string }; status: string }) => void,
            opts: { scope: string }
          ) => void
        }
      }).FB

      if (!FB) {
        reject(new Error('Facebook SDK chưa tải'))
        return
      }

      FB.login(
        (response) => {
          if (response.authResponse?.accessToken) {
            resolve(response.authResponse.accessToken)
          } else {
            reject(new Error('Đăng nhập Facebook bị hủy'))
          }
        },
        { scope: 'public_profile,email' }
      )
    })
  }, [])

  return { loginGoogle, loginFacebook }
}

export function OAuthScripts() {
  return (
    <>
      {GOOGLE_CLIENT_ID && (
        <Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" />
      )}
      {FB_APP_ID && (
        <Script
          src="https://connect.facebook.net/vi_VN/sdk.js"
          strategy="lazyOnload"
          onLoad={() => {
            const FB = (window as unknown as {
              FB?: { init: (cfg: { appId: string; cookie: boolean; xfbml: boolean; version: string }) => void }
            }).FB
            FB?.init({ appId: FB_APP_ID!, cookie: true, xfbml: true, version: 'v19.0' })
          }}
        />
      )}
    </>
  )
}
