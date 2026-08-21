package repository

import (
	"context"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// MarkChapterRead records that (userID, chapterID) reached the read threshold.
// Permanent and monotonic: completed_at is only ever set, never cleared.
//
// The guarded DO UPDATE makes a repeat call a genuine no-op — 0 rows, no new row
// version, no WAL, no index churn — which is why no Redis dedupe sits in front,
// even though the progress endpoint is hit repeatedly while reading.
//
// Races with UpsertReadingHistory (the chapter-open path) are safe in either
// order: that path never assigns completed_at, and this one never clears it.
//
// Returns true when THIS call flipped the chapter to read.
//
// NOTE: RowsAffected is load-bearing here. GORM only switches Create to the
// RETURNING/Scan path when the schema has fields with DB-generated defaults;
// ReadingHistory.ID is assigned in Go, so the plain Exec path runs and
// RowsAffected is meaningful. Do not add a `default:` tag to that ID.
func (r *Repository) MarkChapterRead(ctx context.Context, userID, seriesID, chapterID string) (bool, error) {
	now := time.Now()
	h := &models.ReadingHistory{
		ID:          uuid.New().String(),
		UserID:      userID,
		SeriesID:    seriesID,
		ChapterID:   chapterID,
		FirstReadAt: now,
		LastReadAt:  now,
		ReadCount:   1,
		CompletedAt: &now,
	}
	tx := r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}, {Name: "chapter_id"}},
		DoUpdates: clause.Assignments(map[string]interface{}{"completed_at": now}),
		Where: clause.Where{Exprs: []clause.Expression{
			gorm.Expr("reading_history.completed_at IS NULL"),
		}},
	}).Create(h)
	return tx.RowsAffected > 0, tx.Error
}

// BatchCountReadChapters returns seriesID -> number of chapters the user has
// finished. Only marks whose chapter is STILL published are counted, so
// unpublishing a chapter can never push the numerator above the denominator.
func (r *Repository) BatchCountReadChapters(ctx context.Context, userID string, seriesIDs []string) (map[string]int64, error) {
	out := make(map[string]int64, len(seriesIDs))
	if userID == "" || len(seriesIDs) == 0 {
		return out, nil
	}
	type row struct {
		SeriesID string
		Count    int64
	}
	var rows []row
	err := r.db.WithContext(ctx).
		Table("reading_history rh").
		Select("rh.series_id, COUNT(*) as count").
		Joins("JOIN chapters c ON c.id = rh.chapter_id AND c.status = 'published' AND c.is_deleted = false").
		Where("rh.user_id = ? AND rh.series_id IN ? AND rh.completed_at IS NOT NULL", userID, seriesIDs).
		Group("rh.series_id").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		out[row.SeriesID] = row.Count
	}
	return out, nil
}

// BatchCountPublishedChapters returns seriesID -> published chapter count.
// Counts paid chapters too: the percentage tells the truth about how much of the
// catalogue the user has read, even where a chapter is not unlockable yet.
func (r *Repository) BatchCountPublishedChapters(ctx context.Context, seriesIDs []string) (map[string]int64, error) {
	out := make(map[string]int64, len(seriesIDs))
	if len(seriesIDs) == 0 {
		return out, nil
	}
	type row struct {
		SeriesID string
		Count    int64
	}
	var rows []row
	// Deliberately single-table: callers already filtered series visibility, and
	// staying off the join keeps this index-only on idx_chapters_series_published.
	err := r.db.WithContext(ctx).
		Table("chapters").
		Select("series_id, COUNT(*) as count").
		Where("series_id IN ? AND status = 'published' AND is_deleted = false", seriesIDs).
		Group("series_id").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, row := range rows {
		out[row.SeriesID] = row.Count
	}
	return out, nil
}

// ListReadChapterIDs powers the per-chapter read flags on series detail.
// Served entirely by idx_rh_user_series_done.
func (r *Repository) ListReadChapterIDs(ctx context.Context, userID, seriesID string) (map[string]bool, error) {
	out := map[string]bool{}
	if userID == "" || seriesID == "" {
		return out, nil
	}
	var ids []string
	err := r.db.WithContext(ctx).Model(&models.ReadingHistory{}).
		Where("user_id = ? AND series_id = ? AND completed_at IS NOT NULL", userID, seriesID).
		Pluck("chapter_id", &ids).Error
	for _, id := range ids {
		out[id] = true
	}
	return out, err
}

// CountChapterPages is the manga denominator for server-side position
// derivation, for clients that report only a page number. Index-only on
// chapter_pages' (chapter_id, page_number) unique index.
func (r *Repository) CountChapterPages(ctx context.Context, chapterID string) (int64, error) {
	var n int64
	err := r.db.WithContext(ctx).Table("chapter_pages").
		Where("chapter_id = ?", chapterID).Count(&n).Error
	return n, err
}

// completionFilter narrows reading_progress rows by whether the user has read
// every currently-published chapter of the series. Both subqueries are
// index-only (idx_chapters_series_published / idx_rh_user_series_done).
func completionFilter(db *gorm.DB, caughtUp bool) *gorm.DB {
	const total = `(SELECT count(*) FROM chapters c
	                WHERE c.series_id = reading_progress.series_id
	                  AND c.status = 'published' AND c.is_deleted = false)`
	const done = `(SELECT count(*) FROM reading_history rh
	               JOIN chapters c2 ON c2.id = rh.chapter_id
	                               AND c2.status = 'published' AND c2.is_deleted = false
	               WHERE rh.user_id = reading_progress.user_id
	                 AND rh.series_id = reading_progress.series_id
	                 AND rh.completed_at IS NOT NULL)`
	if caughtUp {
		return db.Where(total + " > 0 AND " + done + " >= " + total)
	}
	return db.Where(total + " = 0 OR " + done + " < " + total)
}

// ListReadingProgressByCompletion backs both library tabs, making them mutually
// exclusive: caughtUp=false is "Đang đọc", caughtUp=true is "Đã đọc hết".
// Unlike the previous ListReadingProgress it also filters deleted/archived
// series, which used to leak into the reading tab.
func (r *Repository) ListReadingProgressByCompletion(
	ctx context.Context, userID string, caughtUp bool, limit, offset int,
) ([]models.ReadingProgress, int64, error) {
	if limit <= 0 {
		limit = 20
	}
	// Built fresh for Count and Find: reusing one *gorm.DB across both is
	// unsupported condition-reuse and this query carries enough clauses to bite.
	base := func() *gorm.DB {
		q := r.db.WithContext(ctx).Model(&models.ReadingProgress{}).
			Joins("JOIN series ON series.id = reading_progress.series_id").
			Where("reading_progress.user_id = ?", userID).
			Where("series.is_deleted = false AND series.is_archived = false")
		return completionFilter(q, caughtUp)
	}

	var total int64
	if err := base().Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.ReadingProgress
	err := base().Preload("Series").Preload("Chapter").
		Order("reading_progress.updated_at desc").
		Limit(limit).Offset(offset).
		Find(&items).Error
	return items, total, err
}
