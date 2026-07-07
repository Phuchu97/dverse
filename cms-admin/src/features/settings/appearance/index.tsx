import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { AppearanceForm } from './appearance-form'

export function SettingsAppearance() {
  const { t } = useTranslation('settings', { keyPrefix: 'appearance' })

  return (
    <ContentSection title={t('title')} desc={t('description')}>
      <AppearanceForm />
    </ContentSection>
  )
}
