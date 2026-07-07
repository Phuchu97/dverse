import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { roles as roleDefs } from './data'

export function useUserRoles() {
  const { t } = useTranslation('users', { keyPrefix: 'roles' })
  return useMemo(
    () =>
      roleDefs.map((role) => ({
        ...role,
        label: t(role.value),
      })),
    [t]
  )
}
