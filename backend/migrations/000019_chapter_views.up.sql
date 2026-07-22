-- Chapter view counting: cumulative counters, daily rollup, reading history

ALTER TABLE chapters ADD COLUMN IF NOT EXISTS view_count BIGINT NOT NULL DEFAULT 0;
ALTER TABLE series ADD COLUMN IF NOT EXISTS view_count BIGINT NOT NULL DEFAULT 0;

CREATE TABLE chapter_view_daily (
    date DATE NOT NULL,
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    view_count BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (date, chapter_id)
);

CREATE INDEX idx_cvd_series_date ON chapter_view_daily(series_id, date);

CREATE TABLE reading_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    first_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    read_count INT NOT NULL DEFAULT 1,
    UNIQUE (user_id, chapter_id)
);

CREATE INDEX idx_rh_user_last_read ON reading_history(user_id, last_read_at DESC);
