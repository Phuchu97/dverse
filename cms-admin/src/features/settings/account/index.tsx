import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { AccountOverview } from './account-overview'

export function SettingsAccount() {
  const { t } = useTranslation('settings', { keyPrefix: 'account' })

  return (
    <ContentSection title={t('title')} desc={t('description')}>
      <AccountOverview />
    </ContentSection>
  )
}
