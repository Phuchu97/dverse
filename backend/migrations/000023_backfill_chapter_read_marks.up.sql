-- Backfill read marks from existing data. Conservative on purpose: a
-- reading_history row only means "chapter was opened", so a chapter is marked
-- read only when the user's current position in that series is already past it.
-- Idempotent (WHERE completed_at IS NULL) — safe to re-run.
--
-- Written as a correlated EXISTS rather than UPDATE ... FROM: Postgres does not
-- allow referencing the update target from a JOIN condition in the FROM clause.

UPDATE reading_history rh
SET completed_at = rh.last_read_at
WHERE rh.completed_at IS NULL
  AND EXISTS (
      SELECT 1
      FROM reading_progress rp
      JOIN chapters cur ON cur.id = rp.chapter_id
      JOIN chapters ch  ON ch.id  = rh.chapter_id
      WHERE rp.user_id   = rh.user_id
        AND rp.series_id = rh.series_id
        AND ch.series_id = rp.series_id
        AND ch.chapter_number < cur.chapter_number
  );
