package repository

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

func visibleSeriesQuery(db *gorm.DB) *gorm.DB {
	return db.Where("series.is_deleted = false AND series.is_archived = false")
}

// publishedSeriesQuery returns series that are public on the end-user app:
// not deleted/archived and with at least one published chapter.
// Series status (ongoing/completed/hiatus/upcoming) is display metadata, not visibility.
func publishedSeriesQuery(db *gorm.DB) *gorm.DB {
	return visibleSeriesQuery(db).Where(`
		EXISTS (
			SELECT 1 FROM chapters c
			WHERE c.series_id = series.id
			  AND c.status = 'published'
			  AND c.is_deleted = false
		)`)
}

// appVisibleSeriesQuery returns series visible on the end-user app, including upcoming
// titles that may not have published chapters yet.
func appVisibleSeriesQuery(db *gorm.DB) *gorm.DB {
	return visibleSeriesQuery(db).Where(`
		series.status = 'upcoming' OR EXISTS (
			SELECT 1 FROM chapters c
			WHERE c.series_id = series.id
			  AND c.status = 'published'
			  AND c.is_deleted = false
		)`)
}

func publishedChapterQuery(db *gorm.DB) *gorm.DB {
	return db.Joins("JOIN series ON series.id = chapters.series_id").
		Where("chapters.status = ? AND chapters.is_deleted = false", "published").
		Where("series.is_deleted = false AND series.is_archived = false")
}

func randomGuestNickname() string {
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	return fmt.Sprintf("Guest-%s", strings.ToUpper(hex.EncodeToString(b)))
}

func (r *Repository) CreateGuestUser(ctx context.Context) (*models.AppUser, error) {
	u := &models.AppUser{
		ID:       uuid.New().String(),
		Nickname: randomGuestNickname(),
		Source:   "guest",
		Status:   "active",
		Language: "vi",
		IsGuest:  true,
	}
	now := time.Now()
	u.CreatedAt = now
	if err := r.db.WithContext(ctx).Create(u).Error; err != nil {
		return nil, err
	}
	return u, nil
}

func (r *Repository) GetAppUserByEmail(ctx context.Context, email string) (*models.AppUser, error) {
	var u models.AppUser
	err := r.db.WithContext(ctx).Where("email = ? AND status = 'active' AND is_guest = false", email).First(&u).Error
	return &u, err
}

func (r *Repository) GetAppUserByPhone(ctx context.Context, phone string) (*models.AppUser, error) {
	var u models.AppUser
	err := r.db.WithContext(ctx).Where("phone = ? AND status = 'active' AND is_guest = false", phone).First(&u).Error
	return &u, err
}

func (r *Repository) CreateAppUser(ctx context.Context, u *models.AppUser) error {
	if u.ID == "" {
		u.ID = uuid.New().String()
	}
	now := time.Now()
	u.CreatedAt = now
	u.IsGuest = false
	if u.Status == "" {
		u.Status = "active"
	}
	if u.Language == "" {
		u.Language = "vi"
	}
	if u.Source == "" {
		u.Source = "email"
	}
	return r.db.WithContext(ctx).Create(u).Error
}

func (r *Repository) UpdateAppUser(ctx context.Context, u *models.AppUser) error {
	now := time.Now()
	u.UpdatedAt = &now
	return r.db.WithContext(ctx).Save(u).Error
}

func (r *Repository) UpdateAppUserLastLogin(ctx context.Context, id string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.AppUser{}).Where("id = ?", id).
		Updates(map[string]any{"last_login_at": now, "updated_at": now}).Error
}

func (r *Repository) UpdateAppUserPassword(ctx context.Context, id, hash string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.AppUser{}).Where("id = ?", id).
		Updates(map[string]any{"password_hash": hash, "updated_at": now}).Error
}

type PublishedSeriesFilter struct {
	Search   string
	GenreID  string
	Format   string
	Sort     string
	Limit    int
	Offset   int
}

func (r *Repository) ListPublishedSeries(ctx context.Context, f PublishedSeriesFilter) ([]models.Series, int64, error) {
	q := publishedSeriesQuery(r.db.WithContext(ctx).Model(&models.Series{}))
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(series.title_vn) LIKE ? OR LOWER(series.title_en) LIKE ? OR LOWER(series.slug) LIKE ?", like, like, like)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres ON series_genres.series_id = series.id").
			Where("series_genres.genre_id = ?", f.GenreID)
	}
	if f.Format != "" {
		q = q.Where("series.format = ?", f.Format)
	}
	var total int64
	q.Count(&total)
	if f.Limit <= 0 {
		f.Limit = 20
	}
	order := "series.updated_at desc NULLS LAST, series.created_at desc"
	switch f.Sort {
	case "title_asc":
		order = "series.title_vn asc"
	case "title_desc":
		order = "series.title_vn desc"
	case "newest":
		order = "series.first_chapter_published_at desc NULLS LAST"
	case "rating":
		order = "series.system_rating desc NULLS LAST"
	}
	var items []models.Series
	err := q.Order(order).Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, total, err
}

func (r *Repository) SearchSeries(ctx context.Context, query string, limit int) ([]models.Series, error) {
	if limit <= 0 {
		limit = 10
	}
	f := PublishedSeriesFilter{Search: query, Limit: limit}
	items, _, err := r.ListPublishedSeries(ctx, f)
	return items, err
}

func (r *Repository) GetPublishedSeriesBySlug(ctx context.Context, slug string) (*models.Series, error) {
	var s models.Series
	err := appVisibleSeriesQuery(r.db.WithContext(ctx)).Where("series.slug = ?", slug).First(&s).Error
	if err != nil {
		return nil, err
	}
	r.loadSeriesTaxonomy(ctx, &s)
	return &s, nil
}

func (r *Repository) ListPublishedChaptersBySeries(ctx context.Context, seriesID string) ([]models.Chapter, error) {
	var items []models.Chapter
	err := publishedChapterQuery(r.db.WithContext(ctx).Model(&models.Chapter{})).
		Where("chapters.series_id = ?", seriesID).
		Order("chapters.chapter_number asc").
		Find(&items).Error
	return items, err
}

func (r *Repository) GetPublishedChapter(ctx context.Context, id string) (*models.Chapter, error) {
	var ch models.Chapter
	err := publishedChapterQuery(r.db.WithContext(ctx).Model(&models.Chapter{})).
		Where("chapters.id = ?", id).
		First(&ch).Error
	return &ch, err
}

type ChapterReadResult struct {
	Chapter     *models.Chapter
	Pages       []models.ChapterPage
	TextContent string
	File        *models.ChapterFile
}

func (r *Repository) GetChapterForRead(ctx context.Context, id string) (*ChapterReadResult, error) {
	ch, err := r.GetPublishedChapter(ctx, id)
	if err != nil {
		return nil, err
	}
	res := &ChapterReadResult{Chapter: ch}
	if ch.Format == "light_novel" || ch.Format == "text" {
		if t, err := r.GetChapterTextContent(ctx, id); err == nil {
			res.TextContent = t.Content
		}
	} else {
		var pages []models.ChapterPage
		_ = r.db.WithContext(ctx).Where("chapter_id = ?", id).Order("page_number asc").Find(&pages).Error
		res.Pages = pages
	}
	if f, err := r.GetChapterFile(ctx, id); err == nil {
		res.File = f
	}
	return res, nil
}

// UpsertReadingProgress stores where the user currently is in a series.
//
// Latest-wins is intentional: this row is a RESUME POINTER, not a progress
// meter. Making percent monotonic would send a reader who scrolled back to
// re-read an earlier page to the end of the chapter next time they open it.
// Series completion lives in reading_history.completed_at instead.
//
// The Where guard skips writes that would not change anything, which matters
// because the reader reports position repeatedly while scrolling.
func (r *Repository) UpsertReadingProgress(ctx context.Context, p *models.ReadingProgress) error {
	if p.ID == "" {
		p.ID = uuid.New().String()
	}
	p.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}, {Name: "series_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"chapter_id", "page_number", "percent", "updated_at"}),
		Where: clause.Where{Exprs: []clause.Expression{
			gorm.Expr(`reading_progress.chapter_id <> excluded.chapter_id
			           OR reading_progress.page_number <> excluded.page_number
			           OR reading_progress.percent <> excluded.percent`),
		}},
	}).Create(p).Error
}

// UpsertReadingHistory records that a user read a chapter. Called at most once
// per dedupe window (30m) per (user, chapter) by the view counting flow.
func (r *Repository) UpsertReadingHistory(ctx context.Context, userID, seriesID, chapterID string) error {
	now := time.Now()
	h := &models.ReadingHistory{
		ID:          uuid.New().String(),
		UserID:      userID,
		SeriesID:    seriesID,
		ChapterID:   chapterID,
		FirstReadAt: now,
		LastReadAt:  now,
		ReadCount:   1,
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "user_id"}, {Name: "chapter_id"}},
		DoUpdates: clause.Assignments(map[string]interface{}{
			"last_read_at": now,
			"read_count":   gorm.Expr("reading_history.read_count + 1"),
		}),
	}).Create(h).Error
}

// ListReadingProgress was replaced by ListReadingProgressByCompletion
// (repository/reading.go), which also filters deleted/archived series and keeps
// the two library tabs mutually exclusive.

func (r *Repository) DeleteReadingProgress(ctx context.Context, userID, seriesID string) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND series_id = ?", userID, seriesID).
		Delete(&models.ReadingProgress{}).Error
}

func (r *Repository) AddFavorite(ctx context.Context, userID, seriesID string) error {
	fav := models.UserFavorite{
		UserID:    userID,
		SeriesID:  seriesID,
		CreatedAt: time.Now(),
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&fav).Error
}

func (r *Repository) RemoveFavorite(ctx context.Context, userID, seriesID string) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND series_id = ?", userID, seriesID).
		Delete(&models.UserFavorite{}).Error
}

func (r *Repository) ListFavorites(ctx context.Context, userID string, limit, offset int) ([]models.UserFavorite, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.UserFavorite{}).Where("user_id = ?", userID)
	var total int64
	q.Count(&total)
	if limit <= 0 {
		limit = 20
	}
	var items []models.UserFavorite
	err := q.Preload("Series").Order("created_at desc").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) CreateRefreshToken(ctx context.Context, userID, tokenHash string, expiresAt time.Time) (*models.AppRefreshToken, error) {
	t := &models.AppRefreshToken{
		ID:        uuid.New().String(),
		UserID:    userID,
		TokenHash: tokenHash,
		ExpiresAt: expiresAt,
		CreatedAt: time.Now(),
	}
	return t, r.db.WithContext(ctx).Create(t).Error
}

func (r *Repository) GetRefreshToken(ctx context.Context, tokenHash string) (*models.AppRefreshToken, error) {
	var t models.AppRefreshToken
	err := r.db.WithContext(ctx).
		Where("token_hash = ? AND revoked_at IS NULL AND expires_at > ?", tokenHash, time.Now()).
		First(&t).Error
	return &t, err
}

func (r *Repository) RevokeRefreshToken(ctx context.Context, tokenHash string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.AppRefreshToken{}).
		Where("token_hash = ?", tokenHash).
		Update("revoked_at", now).Error
}

func (r *Repository) MergeGuestData(ctx context.Context, guestID, userID string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var guestProgress []models.ReadingProgress
		if err := tx.Where("user_id = ?", guestID).Find(&guestProgress).Error; err != nil {
			return err
		}
		for _, gp := range guestProgress {
			var count int64
			tx.Model(&models.ReadingProgress{}).
				Where("user_id = ? AND series_id = ?", userID, gp.SeriesID).
				Count(&count)
			if count == 0 {
				if err := tx.Model(&models.ReadingProgress{}).Where("id = ?", gp.ID).
					Update("user_id", userID).Error; err != nil {
					return err
				}
			}
		}
		if err := tx.Where("user_id = ?", guestID).Delete(&models.ReadingProgress{}).Error; err != nil {
			return err
		}

		var guestFavs []models.UserFavorite
		if err := tx.Where("user_id = ?", guestID).Find(&guestFavs).Error; err != nil {
			return err
		}
		for _, gf := range guestFavs {
			fav := models.UserFavorite{UserID: userID, SeriesID: gf.SeriesID, CreatedAt: gf.CreatedAt}
			_ = tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&fav).Error
		}
		if err := tx.Where("user_id = ?", guestID).Delete(&models.UserFavorite{}).Error; err != nil {
			return err
		}

		if err := tx.Model(&models.SearchHistory{}).Where("user_id = ?", guestID).
			Update("user_id", userID).Error; err != nil {
			return err
		}

		var guestFollows []models.SeriesFollow
		if err := tx.Where("user_id = ?", guestID).Find(&guestFollows).Error; err != nil {
			return err
		}
		for _, gf := range guestFollows {
			follow := models.SeriesFollow{UserID: userID, SeriesID: gf.SeriesID, CreatedAt: gf.CreatedAt}
			_ = tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&follow).Error
		}
		if err := tx.Where("user_id = ?", guestID).Delete(&models.SeriesFollow{}).Error; err != nil {
			return err
		}

		// reading_history carries the permanent "đã đọc" marks that series
		// completion % is derived from — losing it would silently reset the
		// user's progress to 0%. Two statements because UNIQUE (user_id,
		// chapter_id) means a plain re-owner UPDATE can collide with a row the
		// real account already has.
		if err := tx.Exec(`
			UPDATE reading_history real_rh
			SET completed_at  = COALESCE(real_rh.completed_at, guest_rh.completed_at),
			    first_read_at = LEAST(real_rh.first_read_at, guest_rh.first_read_at),
			    last_read_at  = GREATEST(real_rh.last_read_at, guest_rh.last_read_at),
			    read_count    = real_rh.read_count + guest_rh.read_count
			FROM reading_history guest_rh
			WHERE guest_rh.user_id = ? AND real_rh.user_id = ?
			  AND real_rh.chapter_id = guest_rh.chapter_id`, guestID, userID).Error; err != nil {
			return err
		}
		if err := tx.Exec(`
			UPDATE reading_history SET user_id = ?
			WHERE user_id = ?
			  AND NOT EXISTS (SELECT 1 FROM reading_history x
			                  WHERE x.user_id = ? AND x.chapter_id = reading_history.chapter_id)`,
			userID, guestID, userID).Error; err != nil {
			return err
		}
		if err := tx.Where("user_id = ?", guestID).Delete(&models.ReadingHistory{}).Error; err != nil {
			return err
		}

		return tx.Model(&models.AppUser{}).Where("id = ?", guestID).
			Updates(map[string]any{"status": "merged", "updated_at": time.Now()}).Error
	})
}

func (r *Repository) ListCommentsBySeries(ctx context.Context, seriesID string, limit, offset int, sort string) ([]models.Comment, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Comment{}).
		Where("series_id = ? AND is_deleted = false AND parent_id IS NULL", seriesID)
	var total int64
	q.Count(&total)
	if limit <= 0 {
		limit = 20
	}
	order := "created_at desc"
	if sort == "oldest" {
		order = "created_at asc"
	}
	var items []models.Comment
	err := q.Preload("User", func(db *gorm.DB) *gorm.DB {
		return db.Select("id", "nickname", "avatar_url")
	}).Order(order).Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) ListCommentsByChapter(ctx context.Context, chapterID string, limit, offset int, sort string) ([]models.Comment, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Comment{}).
		Where("chapter_id = ? AND is_deleted = false AND parent_id IS NULL", chapterID)
	var total int64
	q.Count(&total)
	if limit <= 0 {
		limit = 20
	}
	order := "created_at desc"
	if sort == "oldest" {
		order = "created_at asc"
	}
	var items []models.Comment
	err := q.Preload("User", func(db *gorm.DB) *gorm.DB {
		return db.Select("id", "nickname", "avatar_url")
	}).Order(order).Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) ListCommentReplies(ctx context.Context, parentID string) ([]models.Comment, error) {
	var items []models.Comment
	err := r.db.WithContext(ctx).Model(&models.Comment{}).
		Where("parent_id = ? AND is_deleted = false", parentID).
		Preload("User", func(db *gorm.DB) *gorm.DB {
			return db.Select("id", "nickname", "avatar_url")
		}).
		Order("created_at asc").
		Find(&items).Error
	return items, err
}

func (r *Repository) CountCommentReactions(ctx context.Context, commentID string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&models.CommentReaction{}).
		Where("comment_id = ?", commentID).
		Count(&count).Error
	return count, err
}

func (r *Repository) CreateComment(ctx context.Context, c *models.Comment) error {
	if c.ID == "" {
		c.ID = uuid.New().String()
	}
	c.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(c).Error
}

func (r *Repository) GetComment(ctx context.Context, id string) (*models.Comment, error) {
	var c models.Comment
	err := r.db.WithContext(ctx).Where("id = ? AND is_deleted = false", id).First(&c).Error
	return &c, err
}

func (r *Repository) UpdateComment(ctx context.Context, id, userID, content string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.Comment{}).
		Where("id = ? AND user_id = ? AND is_deleted = false", id, userID).
		Updates(map[string]any{"content": content, "updated_at": now}).Error
}

func (r *Repository) DeleteComment(ctx context.Context, id, userID string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.Comment{}).
		Where("id = ? AND user_id = ?", id, userID).
		Updates(map[string]any{"is_deleted": true, "updated_at": now}).Error
}

func (r *Repository) UpsertCommentReaction(ctx context.Context, userID, commentID, reaction string) error {
	cr := models.CommentReaction{
		UserID:    userID,
		CommentID: commentID,
		Reaction:  reaction,
		CreatedAt: time.Now(),
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}, {Name: "comment_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"reaction", "created_at"}),
	}).Create(&cr).Error
}

func (r *Repository) RemoveCommentReaction(ctx context.Context, userID, commentID string) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND comment_id = ?", userID, commentID).
		Delete(&models.CommentReaction{}).Error
}

func (r *Repository) UpsertSeriesRating(ctx context.Context, userID, seriesID string, rating int) error {
	now := time.Now()
	sr := models.SeriesRating{
		UserID:    userID,
		SeriesID:  seriesID,
		Rating:    rating,
		CreatedAt: now,
		UpdatedAt: &now,
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}, {Name: "series_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"rating", "updated_at"}),
	}).Create(&sr).Error
}

func (r *Repository) GetSeriesRating(ctx context.Context, userID, seriesID string) (*models.SeriesRating, error) {
	var sr models.SeriesRating
	err := r.db.WithContext(ctx).Where("user_id = ? AND series_id = ?", userID, seriesID).First(&sr).Error
	return &sr, err
}

func (r *Repository) GetSeriesAverageRating(ctx context.Context, seriesID string) (float64, int64, error) {
	var avg float64
	var count int64
	err := r.db.WithContext(ctx).Model(&models.SeriesRating{}).
		Where("series_id = ?", seriesID).
		Select("COALESCE(AVG(rating), 0)").
		Scan(&avg).Error
	if err != nil {
		return 0, 0, err
	}
	r.db.WithContext(ctx).Model(&models.SeriesRating{}).Where("series_id = ?", seriesID).Count(&count)
	return avg, count, nil
}

func (r *Repository) CreateReport(ctx context.Context, report *models.Report) error {
	if report.ID == "" {
		report.ID = uuid.New().String()
	}
	report.CreatedAt = time.Now()
	if report.Status == "" {
		report.Status = "pending"
	}
	return r.db.WithContext(ctx).Create(report).Error
}

func (r *Repository) AddSearchHistory(ctx context.Context, userID, query string) error {
	if strings.TrimSpace(query) == "" {
		return nil
	}
	sh := models.SearchHistory{
		ID:        uuid.New().String(),
		UserID:    userID,
		Query:     query,
		CreatedAt: time.Now(),
	}
	return r.db.WithContext(ctx).Create(&sh).Error
}

func (r *Repository) ListRecentPublishedSeries(ctx context.Context, limit int) ([]models.Series, error) {
	if limit <= 0 {
		limit = 12
	}
	f := PublishedSeriesFilter{Sort: "newest", Limit: limit}
	items, _, err := r.ListPublishedSeries(ctx, f)
	return items, err
}

func (r *Repository) ListNewestPublishedSeriesPaginated(ctx context.Context, limit, offset int) ([]models.Series, int64, error) {
	if limit <= 0 {
		limit = 12
	}
	if offset < 0 {
		offset = 0
	}
	base := publishedSeriesQuery(r.db.WithContext(ctx).Model(&models.Series{}))
	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.Series
	err := base.
		Order("series.first_chapter_published_at desc NULLS LAST, series.created_at desc").
		Offset(offset).
		Limit(limit).
		Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, total, err
}

func (r *Repository) ListUpcomingSeriesPaginated(ctx context.Context, limit, offset int) ([]models.Series, int64, error) {
	if limit <= 0 {
		limit = 20
	}
	if offset < 0 {
		offset = 0
	}
	base := visibleSeriesQuery(r.db.WithContext(ctx).Model(&models.Series{})).
		Where("series.status = ?", "upcoming")
	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.Series
	err := base.
		Order("series.updated_at desc NULLS LAST, series.created_at desc").
		Offset(offset).
		Limit(limit).
		Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, total, err
}

func (r *Repository) ListUpcomingSeries(ctx context.Context, limit int) ([]models.Series, error) {
	items, _, err := r.ListUpcomingSeriesPaginated(ctx, limit, 0)
	return items, err
}

func (r *Repository) ListFeaturedSeries(ctx context.Context, limit int) ([]models.Series, error) {
	if limit <= 0 {
		limit = 20
	}
	var items []models.Series
	err := publishedSeriesQuery(r.db.WithContext(ctx)).
		Order("series.system_rating desc NULLS LAST, series.created_at desc").
		Limit(limit).Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, err
}

func (r *Repository) GetLatestChapterForSeries(ctx context.Context, seriesID string) (*models.Chapter, error) {
	var ch models.Chapter
	err := publishedChapterQuery(r.db.WithContext(ctx).Model(&models.Chapter{})).
		Where("chapters.series_id = ?", seriesID).
		Order("chapters.chapter_number desc").
		First(&ch).Error
	if err != nil {
		return nil, err
	}
	return &ch, nil
}

func (r *Repository) GetPublishedSeriesByID(ctx context.Context, id string) (*models.Series, error) {
	var s models.Series
	err := appVisibleSeriesQuery(r.db.WithContext(ctx)).Where("series.id = ?", id).First(&s).Error
	if err != nil {
		return nil, err
	}
	r.loadSeriesTaxonomy(ctx, &s)
	return &s, nil
}

func (r *Repository) IsSeriesFavorited(ctx context.Context, userID, seriesID string) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&models.UserFavorite{}).
		Where("user_id = ? AND series_id = ?", userID, seriesID).Count(&count).Error
	return count > 0, err
}

func (r *Repository) GetReadingProgressForSeries(ctx context.Context, userID, seriesID string) (*models.ReadingProgress, error) {
	var p models.ReadingProgress
	err := r.db.WithContext(ctx).Where("user_id = ? AND series_id = ?", userID, seriesID).First(&p).Error
	return &p, err
}

func (r *Repository) GetAppUserByGoogleID(ctx context.Context, googleID string) (*models.AppUser, error) {
	var u models.AppUser
	err := r.db.WithContext(ctx).
		Where("google_id = ? AND status = 'active' AND is_guest = false", googleID).
		First(&u).Error
	return &u, err
}

func (r *Repository) GetAppUserByFacebookID(ctx context.Context, facebookID string) (*models.AppUser, error) {
	var u models.AppUser
	err := r.db.WithContext(ctx).
		Where("facebook_id = ? AND status = 'active' AND is_guest = false", facebookID).
		First(&u).Error
	return &u, err
}

type OAuthUserInput struct {
	Email      *string
	Nickname   string
	AvatarURL  string
	GoogleID   *string
	FacebookID *string
	Source     string
}

func (r *Repository) CreateOrUpdateOAuthUser(ctx context.Context, input OAuthUserInput) (*models.AppUser, error) {
	var existing *models.AppUser
	var err error
	if input.GoogleID != nil {
		existing, err = r.GetAppUserByGoogleID(ctx, *input.GoogleID)
		if err != nil && err != gorm.ErrRecordNotFound {
			return nil, err
		}
	} else if input.FacebookID != nil {
		existing, err = r.GetAppUserByFacebookID(ctx, *input.FacebookID)
		if err != nil && err != gorm.ErrRecordNotFound {
			return nil, err
		}
	}
	if existing != nil && err == nil {
		now := time.Now()
		updates := map[string]any{"last_login_at": now, "updated_at": now}
		if input.AvatarURL != "" && existing.AvatarURL == "" {
			updates["avatar_url"] = input.AvatarURL
		}
		if input.Nickname != "" && existing.Nickname == "" {
			updates["nickname"] = input.Nickname
		}
		if err := r.db.WithContext(ctx).Model(&models.AppUser{}).Where("id = ?", existing.ID).Updates(updates).Error; err != nil {
			return nil, err
		}
		return r.GetAppUser(ctx, existing.ID)
	}

	u := &models.AppUser{
		ID:        uuid.New().String(),
		Nickname:  input.Nickname,
		AvatarURL: input.AvatarURL,
		Email:     input.Email,
		GoogleID:  input.GoogleID,
		FacebookID: input.FacebookID,
		Source:    input.Source,
		Status:    "active",
		Language:  "vi",
		IsGuest:   false,
	}
	if u.Nickname == "" {
		if input.Email != nil {
			u.Nickname = *input.Email
		} else {
			u.Nickname = "User"
		}
	}
	now := time.Now()
	u.CreatedAt = now
	u.LastLoginAt = &now
	if err := r.db.WithContext(ctx).Create(u).Error; err != nil {
		return nil, err
	}
	return u, nil
}

func (r *Repository) FollowSeries(ctx context.Context, userID, seriesID string) error {
	follow := models.SeriesFollow{
		UserID:    userID,
		SeriesID:  seriesID,
		CreatedAt: time.Now(),
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&follow).Error
}

func (r *Repository) UnfollowSeries(ctx context.Context, userID, seriesID string) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND series_id = ?", userID, seriesID).
		Delete(&models.SeriesFollow{}).Error
}

func (r *Repository) ListFollowedSeries(ctx context.Context, userID string, limit, offset int) ([]models.SeriesFollow, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.SeriesFollow{}).Where("user_id = ?", userID)
	var total int64
	q.Count(&total)
	if limit <= 0 {
		limit = 20
	}
	var items []models.SeriesFollow
	err := q.Preload("Series").Order("created_at desc").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) IsSeriesFollowed(ctx context.Context, userID, seriesID string) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&models.SeriesFollow{}).
		Where("user_id = ? AND series_id = ?", userID, seriesID).Count(&count).Error
	return count > 0, err
}

// ListCompletedSeries was replaced by ListReadingProgressByCompletion
// (repository/reading.go). The old heuristic — percent >= 100 OR the stored
// chapter being the newest published one — read a chapter position as if it were
// series progress, so it reported "completed" for anyone who simply opened the
// latest chapter.

func (r *Repository) ListRankings(ctx context.Context, rankingType string, limit int) ([]models.Series, error) {
	if limit <= 0 {
		limit = 20
	}
	if rankingType == "views" {
		return r.ListRankingsByViews(ctx, limit, "all")
	}
	q := publishedSeriesQuery(r.db.WithContext(ctx))
	switch rankingType {
	case "rating":
		q = q.Order("series.system_rating desc NULLS LAST, series.created_at desc")
	default:
		q = q.Order("series.first_chapter_published_at desc NULLS LAST, series.created_at desc")
	}
	var items []models.Series
	err := q.Limit(limit).Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, err
}

func rankingViewSince(period string) *time.Time {
	now := time.Now()
	switch period {
	case "week":
		t := now.AddDate(0, 0, -7)
		return &t
	case "month":
		t := now.AddDate(0, -1, 0)
		return &t
	default:
		return nil
	}
}

func (r *Repository) ListRankingsByViews(ctx context.Context, limit int, period string) ([]models.Series, error) {
	if limit <= 0 {
		limit = 20
	}
	since := rankingViewSince(period)
	q := publishedSeriesQuery(r.db.WithContext(ctx))
	if since != nil {
		q = q.Order(clause.Expr{
			SQL: `(SELECT COALESCE(SUM(cvd.view_count), 0) FROM chapter_view_daily cvd WHERE cvd.series_id = series.id AND cvd.date >= ?) DESC, series.created_at DESC`,
			Vars: []interface{}{since.UTC().Format("2006-01-02")},
		})
	} else {
		q = q.Order(`series.view_count DESC, series.created_at DESC`)
	}
	var items []models.Series
	err := q.Limit(limit).Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, err
}

func (r *Repository) ListTrendingByFavorites(ctx context.Context, limit int) ([]models.Series, error) {
	items, _, err := r.ListTrendingByFavoritesPaginated(ctx, limit, 0)
	return items, err
}

func (r *Repository) ListTrendingByFavoritesPaginated(ctx context.Context, limit, offset int) ([]models.Series, int64, error) {
	if limit <= 0 {
		limit = 12
	}
	if offset < 0 {
		offset = 0
	}
	base := publishedSeriesQuery(r.db.WithContext(ctx).Model(&models.Series{}))
	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.Series
	err := base.
		Order(`(
			SELECT COUNT(*) FROM user_favorites uf WHERE uf.series_id = series.id
		) DESC, series.created_at DESC`).
		Offset(offset).
		Limit(limit).
		Find(&items).Error
	for i := range items {
		r.loadSeriesTaxonomy(ctx, &items[i])
	}
	return items, total, err
}

func (r *Repository) BatchCountSeriesViews(ctx context.Context, seriesIDs []string) (map[string]int64, error) {
	return r.BatchCountSeriesViewsSince(ctx, seriesIDs, nil)
}

func (r *Repository) BatchCountSeriesViewsSince(ctx context.Context, seriesIDs []string, since *time.Time) (map[string]int64, error) {
	out := make(map[string]int64, len(seriesIDs))
	if len(seriesIDs) == 0 {
		return out, nil
	}
	type row struct {
		SeriesID string
		Count    int64
	}
	var rows []row
	if since != nil {
		err := r.db.WithContext(ctx).
			Table("chapter_view_daily").
			Select("series_id, COALESCE(SUM(view_count), 0) as count").
			Where("series_id IN ? AND date >= ?", seriesIDs, since.UTC().Format("2006-01-02")).
			Group("series_id").
			Scan(&rows).Error
		if err != nil {
			return nil, err
		}
	} else {
		err := r.db.WithContext(ctx).
			Table("series").
			Select("id as series_id, view_count as count").
			Where("id IN ?", seriesIDs).
			Scan(&rows).Error
		if err != nil {
			return nil, err
		}
	}
	for _, row := range rows {
		out[row.SeriesID] = row.Count
	}
	return out, nil
}

func (r *Repository) BatchGetSeriesAverageRatings(ctx context.Context, seriesIDs []string) (map[string]float64, map[string]int64, error) {
	avgOut := make(map[string]float64, len(seriesIDs))
	countOut := make(map[string]int64, len(seriesIDs))
	if len(seriesIDs) == 0 {
		return avgOut, countOut, nil
	}
	type row struct {
		SeriesID string
		Avg      float64
		Count    int64
	}
	var rows []row
	err := r.db.WithContext(ctx).
		Model(&models.SeriesRating{}).
		Select("series_id, AVG(rating) as avg, COUNT(*) as count").
		Where("series_id IN ?", seriesIDs).
		Group("series_id").
		Scan(&rows).Error
	if err != nil {
		return nil, nil, err
	}
	for _, row := range rows {
		avgOut[row.SeriesID] = row.Avg
		countOut[row.SeriesID] = row.Count
	}
	return avgOut, countOut, nil
}

func (r *Repository) BatchCountSeriesFavorites(ctx context.Context, seriesIDs []string) (map[string]int64, error) {
	out := make(map[string]int64, len(seriesIDs))
	if len(seriesIDs) == 0 {
		return out, nil
	}
	type row struct {
		SeriesID string
		Count    int64
	}
	var rows []row
	err := r.db.WithContext(ctx).
		Model(&models.UserFavorite{}).
		Select("series_id, COUNT(*) as count").
		Where("series_id IN ?", seriesIDs).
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

func (r *Repository) BatchCountSeriesFollows(ctx context.Context, seriesIDs []string) (map[string]int64, error) {
	out := make(map[string]int64, len(seriesIDs))
	if len(seriesIDs) == 0 {
		return out, nil
	}
	type row struct {
		SeriesID string
		Count    int64
	}
	var rows []row
	err := r.db.WithContext(ctx).
		Model(&models.SeriesFollow{}).
		Select("series_id, COUNT(*) as count").
		Where("series_id IN ?", seriesIDs).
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

func (r *Repository) GetGenresByIDs(ctx context.Context, ids []string) ([]models.Genre, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	var items []models.Genre
	err := r.db.WithContext(ctx).Where("id IN ?", ids).Order("name asc").Find(&items).Error
	return items, err
}

func defaultUserSettings(userID string) *models.UserSettings {
	return &models.UserSettings{
		UserID:           userID,
		NotifyNewChapter: true,
		NotifyPromo:      true,
		NotifySystem:     true,
		DownloadWifiOnly: false,
		UpdatedAt:        time.Now(),
	}
}

func (r *Repository) GetUserSettings(ctx context.Context, userID string) (*models.UserSettings, error) {
	var s models.UserSettings
	err := r.db.WithContext(ctx).Where("user_id = ?", userID).First(&s).Error
	if err == gorm.ErrRecordNotFound {
		return defaultUserSettings(userID), nil
	}
	return &s, err
}

func (r *Repository) UpsertUserSettings(ctx context.Context, s *models.UserSettings) error {
	s.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "user_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"notify_new_chapter", "notify_promo", "notify_system", "download_wifi_only", "updated_at",
		}),
	}).Create(s).Error
}
