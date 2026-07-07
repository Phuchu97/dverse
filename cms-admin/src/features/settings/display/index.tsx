import { useTranslation } from 'react-i18next'
import { ContentSection } from '../components/content-section'
import { DisplayForm } from './display-form'

export function SettingsDisplay() {
  const { t } = useTranslation('settings', { keyPrefix: 'display' })

  return (
    <ContentSection title={t('title')} desc={t('description')}>
      <DisplayForm />
    </ContentSection>
  )
}
