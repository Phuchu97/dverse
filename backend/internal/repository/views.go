package repository

import (
	"context"
	"time"

	"gorm.io/gorm"
)

// ApplyViewDeltas persists accumulated view counts from Redis into Postgres:
// increments chapters.view_count, propagates summed deltas to series.view_count,
// and upserts the chapter_view_daily rollup for today's date (UTC).
func (r *Repository) ApplyViewDeltas(ctx context.Context, deltas map[string]int64) error {
	if len(deltas) == 0 {
		return nil
	}

	chapterIDs := make([]string, 0, len(deltas))
	for id := range deltas {
		chapterIDs = append(chapterIDs, id)
	}

	type chapterSeriesRow struct {
		ID       string
		SeriesID string
	}
	var rows []chapterSeriesRow
	if err := r.db.WithContext(ctx).
		Table("chapters").
		Select("id, series_id").
		Where("id IN ?", chapterIDs).
		Scan(&rows).Error; err != nil {
		return err
	}

	seriesOf := make(map[string]string, len(rows))
	for _, row := range rows {
		seriesOf[row.ID] = row.SeriesID
	}

	seriesDeltas := make(map[string]int64)
	for chapterID, delta := range deltas {
		if seriesID, ok := seriesOf[chapterID]; ok {
			seriesDeltas[seriesID] += delta
		}
	}

	today := time.Now().UTC().Format("2006-01-02")

	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for chapterID, delta := range deltas {
			seriesID, ok := seriesOf[chapterID]
			if !ok {
				// chapter deleted between INCR and flush — drop the delta
				continue
			}
			if err := tx.Exec(
				`UPDATE chapters SET view_count = view_count + ? WHERE id = ?`,
				delta, chapterID,
			).Error; err != nil {
				return err
			}
			if err := tx.Exec(
				`INSERT INTO chapter_view_daily (date, chapter_id, series_id, view_count)
				 VALUES (?, ?, ?, ?)
				 ON CONFLICT (date, chapter_id)
				 DO UPDATE SET view_count = chapter_view_daily.view_count + EXCLUDED.view_count`,
				today, chapterID, seriesID, delta,
			).Error; err != nil {
				return err
			}
		}
		for seriesID, delta := range seriesDeltas {
			if err := tx.Exec(
				`UPDATE series SET view_count = view_count + ? WHERE id = ?`,
				delta, seriesID,
			).Error; err != nil {
				return err
			}
		}
		return nil
	})
}
