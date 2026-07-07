import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { ProfileForm } from './profile-form'

export function SettingsProfile() {
  const { t } = useTranslation('settings', { keyPrefix: 'profile' })

  return (
    <ContentSection
      title={t('title')}
      desc={t('description')}
    >
      <ProfileForm />
    </ContentSection>
  )
}
