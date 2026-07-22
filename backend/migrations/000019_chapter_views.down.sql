DROP TABLE IF EXISTS reading_history;
DROP TABLE IF EXISTS chapter_view_daily;
ALTER TABLE series DROP COLUMN IF EXISTS view_count;
ALTER TABLE chapters DROP COLUMN IF EXISTS view_count;
