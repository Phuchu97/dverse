import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/** Display label for CMS role names stored in English in the database. */
export function useRoleLabel(roleName: string | undefined): string {
  const { t } = useTranslation('roles')

  return useMemo(() => {
    if (!roleName) return ''
    return t(`roleLabels.${roleName}`, { defaultValue: roleName })
  }, [roleName, t])
}
