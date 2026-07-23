UPDATE content_formats
SET is_visible = true, updated_at = now()
WHERE code IN ('webtoon', 'novel');

UPDATE content_formats SET sort_order = 1, updated_at = now() WHERE code = 'manga';
UPDATE content_formats SET sort_order = 2, updated_at = now() WHERE code = 'webtoon';
UPDATE content_formats SET sort_order = 3, updated_at = now() WHERE code = 'light_novel';
UPDATE content_formats SET sort_order = 4, updated_at = now() WHERE code = 'novel';
