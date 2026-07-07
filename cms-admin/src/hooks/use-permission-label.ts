import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/** Display label for permission codes stored in the database. */
export function usePermissionLabel(code: string | undefined): string {
  const { t } = useTranslation('roles')

  return useMemo(() => {
    if (!code) return ''
    return t(`permissionLabels.${code}`, { defaultValue: code })
  }, [code, t])
}

/** Display label for permission module groupings. */
export function usePermissionModuleLabel(module: string | undefined): string {
  const { t } = useTranslation('roles')

  return useMemo(() => {
    if (!module) return ''
    return t(`moduleLabels.${module}`, { defaultValue: module })
  }, [module, t])
}
