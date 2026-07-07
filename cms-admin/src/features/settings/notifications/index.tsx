import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { NotificationsForm } from './notifications-form'

export function SettingsNotifications() {
  const { t } = useTranslation('settings', { keyPrefix: 'notifications' })

  return (
    <ContentSection title={t('title')} desc={t('description')}>
      <NotificationsForm />
    </ContentSection>
  )
}
