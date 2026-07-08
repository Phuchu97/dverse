-- Allow metadata hard-delete: cascade junction rows instead of blocking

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

ALTER TABLE series_translators DROP CONSTRAINT IF EXISTS series_translators_translator_id_fkey;
ALTER TABLE series_translators
  ADD CONSTRAINT series_translators_translator_id_fkey
  FOREIGN KEY (translator_id) REFERENCES translators(id) ON DELETE CASCADE;
