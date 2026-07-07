-- Series-level discussion comments (detail page)

ALTER TABLE comments ALTER COLUMN chapter_id DROP NOT NULL;

ALTER TABLE comments
    ADD COLUMN IF NOT EXISTS series_id UUID REFERENCES series(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_comments_series ON comments(series_id);

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_target_check;

ALTER TABLE comments ADD CONSTRAINT comments_target_check CHECK (
    (chapter_id IS NOT NULL AND series_id IS NULL)
    OR (chapter_id IS NULL AND series_id IS NOT NULL)
);
