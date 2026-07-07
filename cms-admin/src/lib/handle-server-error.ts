import { AxiosError } from 'axios'
import { toast } from 'sonner'
import i18n, { translateApiMessage } from '@/lib/i18n'

export function handleServerError(error: unknown) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log(error)
  }

  let errMsg = i18n.t('somethingWentWrong')

  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    Number(error.status) === 204
  ) {
    errMsg = i18n.t('noContent')
  }

  if (error instanceof AxiosError) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message.length > 0) {
      errMsg = translateApiMessage(message)
    } else {
      const title = error.response?.data?.title
      if (typeof title === 'string' && title.length > 0) {
        errMsg = translateApiMessage(title)
      }
    }
  }

  toast.error(errMsg)
}
