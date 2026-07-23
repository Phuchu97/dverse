import type { NotificationRule } from '@/lib/api/system'

const PLACEHOLDER_RE = /\{\{([^}]*)\}\}/g
const VAR_NAME_RE = /^[a-z][a-z0-9_]*$/

export const NOTIFICATION_RULE_VARS: Record<
  NotificationRule['eventType'],
  readonly string[]
> = {
  new_chapter: ['series', 'chapter_number'],
  series_completed: ['series'],
}

export type NotificationTemplateValidationError =
  | { type: 'empty' }
  | { type: 'spaces'; raw: string }
  | { type: 'invalidName'; raw: string }
  | { type: 'unknown'; name: string }
  | { type: 'malformed' }

export function findInvalidNotificationTemplatePlaceholders(
  eventType: NotificationRule['eventType'],
  template: string
): NotificationTemplateValidationError | null {
  const allowed = new Set(NOTIFICATION_RULE_VARS[eventType])

  for (const match of template.matchAll(PLACEHOLDER_RE)) {
    const raw = match[1]
    const name = raw.trim()

    if (!name) return { type: 'empty' }
    if (raw !== name) return { type: 'spaces', raw }
    if (!VAR_NAME_RE.test(name)) return { type: 'invalidName', raw: name }
    if (!allowed.has(name)) return { type: 'unknown', name }
  }

  const remainder = template.replace(PLACEHOLDER_RE, '')
  if (remainder.includes('{{')) return { type: 'malformed' }

  return null
}

export function validateNotificationRuleTemplates(
  eventType: NotificationRule['eventType'],
  titleTemplate: string,
  bodyTemplate: string
): { field: 'titleTemplate' | 'bodyTemplate'; error: NotificationTemplateValidationError } | null {
  const titleError = findInvalidNotificationTemplatePlaceholders(
    eventType,
    titleTemplate
  )
  if (titleError) return { field: 'titleTemplate', error: titleError }

  const bodyError = findInvalidNotificationTemplatePlaceholders(
    eventType,
    bodyTemplate
  )
  if (bodyError) return { field: 'bodyTemplate', error: bodyError }

  return null
}

export function formatAllowedNotificationVars(
  eventType: NotificationRule['eventType']
): string {
  return NOTIFICATION_RULE_VARS[eventType].map((name) => `{{${name}}}`).join(', ')
}
