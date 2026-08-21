CREATE INDEX IF NOT EXISTS idx_reading_progress_user ON reading_progress (user_id);

DROP INDEX IF EXISTS idx_reading_progress_user_updated;
DROP INDEX IF EXISTS idx_chapters_series_published;
DROP INDEX IF EXISTS idx_rh_user_series_done;

ALTER TABLE reading_history DROP COLUMN IF EXISTS completed_at;
