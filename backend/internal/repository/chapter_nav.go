package repository

import (
	"context"

	"gorm.io/gorm"
)

// publishedChaptersOf is the shared visibility predicate for a series' chapters,
// matching publishedChapterQuery but scoped to one series and without the join
// (callers have already resolved the series).
func (r *Repository) publishedChaptersOf(ctx context.Context, seriesID string) *gorm.DB {
	return r.db.WithContext(ctx).Table("chapters").
		Where("series_id = ? AND status = 'published' AND is_deleted = false", seriesID)
}

// GetAdjacentPublishedChapterIDs returns the ids of the chapters immediately
// before and after chapterNumber within a series. Empty string means there is
// none on that side.
//
// This replaces the reader's old approach of downloading every chapter of the
// series just to find its neighbours — 413 KB on a 1989-chapter series.
func (r *Repository) GetAdjacentPublishedChapterIDs(
	ctx context.Context, seriesID string, chapterNumber int,
) (prevID string, nextID string, err error) {
	var prev []string
	if err = r.publishedChaptersOf(ctx, seriesID).
		Select("id").
		Where("chapter_number < ?", chapterNumber).
		Order("chapter_number desc").
		Limit(1).
		Pluck("id", &prev).Error; err != nil {
		return "", "", err
	}
	if len(prev) > 0 {
		prevID = prev[0]
	}

	var next []string
	if err = r.publishedChaptersOf(ctx, seriesID).
		Select("id").
		Where("chapter_number > ?", chapterNumber).
		Order("chapter_number asc").
		Limit(1).
		Pluck("id", &next).Error; err != nil {
		return "", "", err
	}
	if len(next) > 0 {
		nextID = next[0]
	}
	return prevID, nextID, nil
}

// CountPublishedChaptersBySeries counts published chapters of one series.
// Index-only on idx_chapters_series_published.
func (r *Repository) CountPublishedChaptersBySeries(ctx context.Context, seriesID string) (int64, error) {
	var n int64
	err := r.publishedChaptersOf(ctx, seriesID).Count(&n).Error
	return n, err
}

// GetPublishedChapterPosition returns the 1-based position of chapterNumber in
// the series' published chapter order — "chương thứ N / M" in the reader.
func (r *Repository) GetPublishedChapterPosition(ctx context.Context, seriesID string, chapterNumber int) (int64, error) {
	var n int64
	err := r.publishedChaptersOf(ctx, seriesID).
		Where("chapter_number <= ?", chapterNumber).
		Count(&n).Error
	return n, err
}

// ChapterRef is the lean shape the chapter picker needs: enough to render a
// number grid and mark locked/read chapters, and nothing else. Deliberately
// excludes titleEn/format/publishedAt, which the picker never shows.
type ChapterRef struct {
	ID            string `json:"id"`
	ChapterNumber int    `json:"chapterNumber"`
	TitleVN       string `json:"titleVn,omitempty" gorm:"column:title_vn"`
	UnlockType    string `json:"unlockType" gorm:"column:unlock_type"`
}

// ListPublishedChapterRefs returns one page of a series' published chapters in
// reading order, for the reader's chapter picker.
func (r *Repository) ListPublishedChapterRefs(
	ctx context.Context, seriesID string, limit, offset int,
) ([]ChapterRef, int64, error) {
	total, err := r.CountPublishedChaptersBySeries(ctx, seriesID)
	if err != nil {
		return nil, 0, err
	}
	if limit <= 0 {
		limit = 60
	}
	var items []ChapterRef
	err = r.publishedChaptersOf(ctx, seriesID).
		Select("id, chapter_number, title_vn, unlock_type").
		Order("chapter_number asc").
		Limit(limit).Offset(offset).
		Scan(&items).Error
	return items, total, err
}
