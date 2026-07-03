DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS series_ratings;
DROP TABLE IF EXISTS comment_reactions;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS search_history;
DROP TABLE IF EXISTS app_refresh_tokens;
DROP TABLE IF EXISTS user_favorites;
DROP TABLE IF EXISTS reading_progress;
ALTER TABLE users DROP COLUMN IF EXISTS last_login_at;
