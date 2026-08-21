-- No-op by design: read marks are permanent and monotonic per product
-- requirement, and a backfilled mark is indistinguishable from an earned one
-- (both set completed_at). Clearing them would violate the invariant this
-- feature exists to guarantee. Roll back 000022 to drop the column entirely.
SELECT 1;
