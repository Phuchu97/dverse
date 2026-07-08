DELETE FROM role_permissions
WHERE permission_id IN (SELECT id FROM permissions WHERE code LIKE 'metadata.%');

DELETE FROM permissions WHERE code LIKE 'metadata.%';

DROP TABLE IF EXISTS series_translators;

ALTER TABLE series
  DROP COLUMN IF EXISTS author_id,
  DROP COLUMN IF EXISTS publisher_id,
  DROP COLUMN IF EXISTS origin_country_id;

DROP TABLE IF EXISTS translators;
DROP TABLE IF EXISTS countries;
DROP TABLE IF EXISTS publishers;
DROP TABLE IF EXISTS authors;
DROP TABLE IF EXISTS content_formats;
DROP TABLE IF EXISTS age_ratings;

ALTER TABLE series_genres DROP CONSTRAINT IF EXISTS series_genres_genre_id_fkey;
ALTER TABLE series_genres
  ADD CONSTRAINT series_genres_genre_id_fkey
  FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE;

ALTER TABLE series_tropes DROP CONSTRAINT IF EXISTS series_tropes_trope_id_fkey;
ALTER TABLE series_tropes
  ADD CONSTRAINT series_tropes_trope_id_fkey
  FOREIGN KEY (trope_id) REFERENCES tropes(id) ON DELETE CASCADE;

ALTER TABLE series_moods DROP CONSTRAINT IF EXISTS series_moods_mood_id_fkey;
ALTER TABLE series_moods
  ADD CONSTRAINT series_moods_mood_id_fkey
  FOREIGN KEY (mood_id) REFERENCES moods(id) ON DELETE CASCADE;

ALTER TABLE genres
  DROP COLUMN IF EXISTS slug,
  DROP COLUMN IF EXISTS is_visible,
  DROP COLUMN IF EXISTS created_at,
  DROP COLUMN IF EXISTS updated_at;

ALTER TABLE tropes
  DROP COLUMN IF EXISTS slug,
  DROP COLUMN IF EXISTS is_visible,
  DROP COLUMN IF EXISTS created_at,
  DROP COLUMN IF EXISTS updated_at;

ALTER TABLE moods
  DROP COLUMN IF EXISTS slug,
  DROP COLUMN IF EXISTS is_visible,
  DROP COLUMN IF EXISTS created_at,
  DROP COLUMN IF EXISTS updated_at;

DROP INDEX IF EXISTS idx_genres_slug;
DROP INDEX IF EXISTS idx_tropes_slug;
DROP INDEX IF EXISTS idx_moods_slug;
