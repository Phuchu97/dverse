DELETE FROM role_permissions
WHERE permission_id IN (SELECT id FROM permissions WHERE code LIKE 'moderation.%');

DELETE FROM permissions WHERE code LIKE 'moderation.%';

DROP TABLE IF EXISTS forbidden_words;

ALTER TABLE reports
  DROP COLUMN IF EXISTS admin_notes,
  DROP COLUMN IF EXISTS reviewed_at,
  DROP COLUMN IF EXISTS reviewed_by;
