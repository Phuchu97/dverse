ALTER TABLE series ADD COLUMN IF NOT EXISTS format VARCHAR(20) NOT NULL DEFAULT 'manga';

UPDATE chapters SET format = 'manga' WHERE format IN ('webtoon', 'manga');
UPDATE chapters SET format = 'light_novel' WHERE format IN ('light_novel', 'text', 'ebook', 'pdf', 'epub');

UPDATE series s
SET format = sub.fmt
FROM (
    SELECT DISTINCT ON (series_id) series_id, format AS fmt
    FROM chapters
    WHERE is_deleted = false
    ORDER BY series_id, chapter_number
) sub
WHERE s.id = sub.series_id;

ALTER TABLE chapters ALTER COLUMN format SET DEFAULT 'manga';
