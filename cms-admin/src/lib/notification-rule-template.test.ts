import { describe, expect, it } from 'vitest'
import {
  findInvalidNotificationTemplatePlaceholders,
  validateNotificationRuleTemplates,
} from './notification-rule-template'

describe('notification-rule-template', () => {
  it('accepts valid new_chapter placeholders', () => {
    expect(
      findInvalidNotificationTemplatePlaceholders(
        'new_chapter',
        '{{series}} — Chương {{chapter_number}}'
      )
    ).toBeNull()
  })

  it('rejects unknown variables', () => {
    expect(
      findInvalidNotificationTemplatePlaceholders('new_chapter', '{{chapter}} mới')
        ?.type
    ).toBe('unknown')
  })

  it('rejects spaces inside braces', () => {
    expect(
      findInvalidNotificationTemplatePlaceholders('new_chapter', '{{ series }}')
        ?.type
    ).toBe('spaces')
  })

  it('returns field for invalid body template', () => {
    expect(
      validateNotificationRuleTemplates(
        'series_completed',
        '{{series}} xong',
        'Chương {{chapter_number}}'
      )
    ).toEqual({
      field: 'bodyTemplate',
      error: { type: 'unknown', name: 'chapter_number' },
    })
  })
})
