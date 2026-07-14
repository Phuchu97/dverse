import { viResources } from '@/locales'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

void i18n.use(initReactI18next).init({
  lng: 'vi',
  fallbackLng: 'vi',
  defaultNS: 'common',
  ns: Object.keys(viResources),
  resources: {
    vi: viResources,
  },
  interpolation: {
    escapeValue: false,
  },
})

/** Map common backend error messages to Vietnamese. */
const API_MESSAGE_MAP: Record<string, string> = {
  forbidden: 'errors:api.forbidden',
  'not found': 'errors:api.notFound',
  'permission denied': 'errors:api.permissionDenied',
  'invalid email or password': 'errors:api.invalidCredentials',
  'session expired': 'errors:api.sessionExpired',
  unauthorized: 'errors:api.unauthorized',
  'missing authorization header': 'errors:api.unauthorized',
  'invalid or expired token': 'errors:api.sessionExpired',
}

export function translateApiMessage(message: string): string {
  const key = API_MESSAGE_MAP[message.toLowerCase()]
  if (key) {
    return (i18n.t as (k: string) => string)(key)
  }
  return message
}

export default i18n
