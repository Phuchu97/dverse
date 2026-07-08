-- Moderation: violation reports review + forbidden words

ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES cms_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_notes TEXT;

CREATE TABLE IF NOT EXISTS forbidden_words (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    word VARCHAR(200) NOT NULL,
    category VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_forbidden_words_word_lower ON forbidden_words (LOWER(word));
CREATE INDEX IF NOT EXISTS idx_forbidden_words_active ON forbidden_words (is_active) WHERE is_active = true;

INSERT INTO forbidden_words (word, category)
SELECT v.word, v.category
FROM (VALUES
  ('fuck', 'general'),
  ('shit', 'general'),
  ('bitch', 'general'),
  ('asshole', 'general'),
  ('damn', 'general'),
  ('địt', 'general'),
  ('đụ', 'general'),
  ('đéo', 'general'),
  ('lồn', 'general'),
  ('cặc', 'general'),
  ('đĩ', 'general'),
  ('chó', 'general'),
  ('ngu', 'general')
) AS v(word, category)
WHERE NOT EXISTS (
  SELECT 1 FROM forbidden_words fw WHERE LOWER(fw.word) = LOWER(v.word)
);

INSERT INTO permissions (id, code, module, description) VALUES
  ('00000000-0000-0000-0017-000000000001', 'moderation.view', 'moderation', 'View reports and forbidden words'),
  ('00000000-0000-0000-0017-000000000002', 'moderation.edit', 'moderation', 'Review reports and manage forbidden words'),
  ('00000000-0000-0000-0017-000000000003', 'moderation.delete', 'moderation', 'Delete forbidden words'),
  ('00000000-0000-0000-0017-000000000004', 'moderation.import', 'moderation', 'Import forbidden words')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions WHERE code LIKE 'moderation.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions WHERE code LIKE 'moderation.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000005', id FROM permissions WHERE code LIKE 'moderation.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000007', id FROM permissions WHERE code = 'moderation.view'
ON CONFLICT DO NOTHING;
