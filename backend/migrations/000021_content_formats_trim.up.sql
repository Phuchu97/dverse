-- Only manga and light_novel are selectable for new series/chapters.
UPDATE content_formats
SET is_visible = false, updated_at = now()
WHERE code IN ('webtoon', 'novel');

UPDATE content_formats SET sort_order = 1, updated_at = now() WHERE code = 'manga';
UPDATE content_formats SET sort_order = 2, updated_at = now() WHERE code = 'light_novel';
