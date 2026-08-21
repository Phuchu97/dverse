-- Chapter read markers (position past threshold => "đã đọc") + series completion aggregates

ALTER TABLE reading_history ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Numerator: a user's read chapters per series. Also serves the per-chapter
-- read flags on the series detail page.
CREATE INDEX IF NOT EXISTS idx_rh_user_series_done
    ON reading_history (user_id, series_id)
    WHERE completed_at IS NOT NULL;

-- Denominator: published chapters per series (index-only COUNT).
CREATE INDEX IF NOT EXISTS idx_chapters_series_published
    ON chapters (series_id)
    WHERE status = 'published' AND is_deleted = false;

-- "Tiếp tục đọc" / library ordering. UNIQUE (user_id, series_id) already covers
-- user_id-only lookups, so idx_reading_progress_user was redundant: swapping it
-- keeps the index count flat and removes the sort from every library query.
CREATE INDEX IF NOT EXISTS idx_reading_progress_user_updated
    ON reading_progress (user_id, updated_at DESC);

DROP INDEX IF EXISTS idx_reading_progress_user;
