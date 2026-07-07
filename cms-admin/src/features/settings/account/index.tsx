import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { AccountForm } from './account-form'

export function SettingsAccount() {
  const { t } = useTranslation('settings', { keyPrefix: 'account' })

  return (
    <ContentSection title={t('title')} desc={t('description')}>
      <AccountForm />
    </ContentSection>
  )
}
