DELETE FROM comments WHERE series_id IS NOT NULL;

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_target_check;

DROP INDEX IF EXISTS idx_comments_series;

ALTER TABLE comments DROP COLUMN IF EXISTS series_id;

ALTER TABLE comments ALTER COLUMN chapter_id SET NOT NULL;
