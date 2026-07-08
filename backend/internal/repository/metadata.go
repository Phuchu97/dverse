package repository

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type MetadataListFilter struct {
	Search      string
	VisibleOnly bool
	Limit       int
	Offset      int
}

type MetadataItem struct {
	ID          string     `json:"id"`
	Code        string     `json:"code,omitempty"`
	Name        string     `json:"name"`
	Slug        string     `json:"slug,omitempty"`
	Description string     `json:"description,omitempty"`
	MinAge      *int       `json:"minAge,omitempty"`
	SortOrder   int        `json:"sortOrder,omitempty"`
	IsVisible   bool       `json:"isVisible"`
	UsageCount  int64      `json:"usageCount"`
	CreatedAt   time.Time  `json:"createdAt"`
	UpdatedAt   *time.Time `json:"updatedAt,omitempty"`
}

func slugifyMetadataName(name string) string {
	s := strings.ToLower(strings.TrimSpace(name))
	var b strings.Builder
	lastDash := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			lastDash = false
			continue
		}
		if !lastDash {
			b.WriteRune('-')
			lastDash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = uuid.New().String()[:8]
	}
	return out
}

func uniqueMetadataSlug(ctx context.Context, db *gorm.DB, table, slug, excludeID string) (string, error) {
	base := slug
	for i := 0; i < 100; i++ {
		candidate := base
		if i > 0 {
			candidate = fmt.Sprintf("%s-%d", base, i)
		}
		q := db.WithContext(ctx).Table(table).Where("slug = ?", candidate)
		if excludeID != "" {
			q = q.Where("id <> ?", excludeID)
		}
		var count int64
		if err := q.Count(&count).Error; err != nil {
			return "", err
		}
		if count == 0 {
			return candidate, nil
		}
	}
	return "", fmt.Errorf("could not generate unique slug")
}

func (r *Repository) listNamedMetadata(
	ctx context.Context,
	table string,
	usageSQL string,
	filter MetadataListFilter,
) ([]MetadataItem, int64, error) {
	q := r.db.WithContext(ctx).Table(table)
	if filter.VisibleOnly {
		q = q.Where("is_visible = true")
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("lower(name) LIKE ? OR lower(slug) LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	q = q.Order("name asc")
	if filter.Limit > 0 {
		q = q.Limit(filter.Limit).Offset(filter.Offset)
	}
	rows := make([]models.MetadataBase, 0)
	if err := q.Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	items := make([]MetadataItem, 0, len(rows))
	for _, row := range rows {
		var usage int64
		_ = r.db.WithContext(ctx).Raw(usageSQL, row.ID).Scan(&usage).Error
		items = append(items, MetadataItem{
			ID:         row.ID,
			Name:       row.Name,
			Slug:       row.Slug,
			IsVisible:  row.IsVisible,
			UsageCount: usage,
			CreatedAt:  row.CreatedAt,
			UpdatedAt:  row.UpdatedAt,
		})
	}
	return items, total, nil
}

func (r *Repository) createNamedMetadata(ctx context.Context, table string, name string) (*models.MetadataBase, error) {
	slug, err := uniqueMetadataSlug(ctx, r.db, table, slugifyMetadataName(name), "")
	if err != nil {
		return nil, err
	}
	now := time.Now()
	item := models.MetadataBase{
		ID:        uuid.New().String(),
		Name:      strings.TrimSpace(name),
		Slug:      slug,
		IsVisible: true,
		CreatedAt: now,
	}
	if err := r.db.WithContext(ctx).Table(table).Create(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) updateNamedMetadata(ctx context.Context, table, id, name string) (*models.MetadataBase, error) {
	var item models.MetadataBase
	if err := r.db.WithContext(ctx).Table(table).Where("id = ?", id).First(&item).Error; err != nil {
		return nil, err
	}
	trimmed := strings.TrimSpace(name)
	updates := map[string]any{
		"name":       trimmed,
		"updated_at": time.Now(),
	}
	if slugifyMetadataName(trimmed) != item.Slug {
		slug, err := uniqueMetadataSlug(ctx, r.db, table, slugifyMetadataName(trimmed), id)
		if err != nil {
			return nil, err
		}
		updates["slug"] = slug
	}
	if err := r.db.WithContext(ctx).Table(table).Where("id = ?", id).Updates(updates).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Table(table).Where("id = ?", id).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) setNamedMetadataVisibility(ctx context.Context, table, id string, visible bool) error {
	return r.db.WithContext(ctx).Table(table).Where("id = ?", id).
		Updates(map[string]any{"is_visible": visible, "updated_at": time.Now()}).Error
}

func (r *Repository) deleteNamedMetadata(ctx context.Context, table, id string) error {
	return r.db.WithContext(ctx).Table(table).Where("id = ?", id).Delete(nil).Error
}

func (r *Repository) getNamedMetadataUsage(ctx context.Context, sql string, id string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Raw(sql, id).Scan(&count).Error
	return count, err
}

// Genres
func (r *Repository) ListGenresMetadata(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "genres", "SELECT COUNT(*) FROM series_genres WHERE genre_id = ?", filter)
}

func (r *Repository) CreateGenre(ctx context.Context, name string) (*models.Genre, error) {
	base, err := r.createNamedMetadata(ctx, "genres", name)
	if err != nil {
		return nil, err
	}
	return &models.Genre{MetadataBase: *base}, nil
}

func (r *Repository) UpdateGenre(ctx context.Context, id, name string) (*models.Genre, error) {
	base, err := r.updateNamedMetadata(ctx, "genres", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Genre{MetadataBase: *base}, nil
}

func (r *Repository) SetGenreVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "genres", id, visible)
}

func (r *Repository) DeleteGenre(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "genres", id)
}

// Tropes
func (r *Repository) ListTropesMetadata(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "tropes", "SELECT COUNT(*) FROM series_tropes WHERE trope_id = ?", filter)
}

func (r *Repository) CreateTrope(ctx context.Context, name string) (*models.Trope, error) {
	base, err := r.createNamedMetadata(ctx, "tropes", name)
	if err != nil {
		return nil, err
	}
	return &models.Trope{MetadataBase: *base}, nil
}

func (r *Repository) UpdateTrope(ctx context.Context, id, name string) (*models.Trope, error) {
	base, err := r.updateNamedMetadata(ctx, "tropes", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Trope{MetadataBase: *base}, nil
}

func (r *Repository) SetTropeVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "tropes", id, visible)
}

func (r *Repository) DeleteTrope(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "tropes", id)
}

// Moods
func (r *Repository) ListMoodsMetadata(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "moods", "SELECT COUNT(*) FROM series_moods WHERE mood_id = ?", filter)
}

func (r *Repository) CreateMood(ctx context.Context, name string) (*models.Mood, error) {
	base, err := r.createNamedMetadata(ctx, "moods", name)
	if err != nil {
		return nil, err
	}
	return &models.Mood{MetadataBase: *base}, nil
}

func (r *Repository) UpdateMood(ctx context.Context, id, name string) (*models.Mood, error) {
	base, err := r.updateNamedMetadata(ctx, "moods", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Mood{MetadataBase: *base}, nil
}

func (r *Repository) SetMoodVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "moods", id, visible)
}

func (r *Repository) DeleteMood(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "moods", id)
}

// Authors
func (r *Repository) ListAuthors(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "authors", "SELECT COUNT(*) FROM series WHERE author_id = ?", filter)
}

func (r *Repository) CreateAuthor(ctx context.Context, name string) (*models.Author, error) {
	base, err := r.createNamedMetadata(ctx, "authors", name)
	if err != nil {
		return nil, err
	}
	return &models.Author{MetadataBase: *base}, nil
}

func (r *Repository) UpdateAuthor(ctx context.Context, id, name string) (*models.Author, error) {
	base, err := r.updateNamedMetadata(ctx, "authors", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Author{MetadataBase: *base}, nil
}

func (r *Repository) SetAuthorVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "authors", id, visible)
}

func (r *Repository) DeleteAuthor(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "authors", id)
}

// Publishers
func (r *Repository) ListPublishers(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "publishers", "SELECT COUNT(*) FROM series WHERE publisher_id = ?", filter)
}

func (r *Repository) CreatePublisher(ctx context.Context, name string) (*models.Publisher, error) {
	base, err := r.createNamedMetadata(ctx, "publishers", name)
	if err != nil {
		return nil, err
	}
	return &models.Publisher{MetadataBase: *base}, nil
}

func (r *Repository) UpdatePublisher(ctx context.Context, id, name string) (*models.Publisher, error) {
	base, err := r.updateNamedMetadata(ctx, "publishers", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Publisher{MetadataBase: *base}, nil
}

func (r *Repository) SetPublisherVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "publishers", id, visible)
}

func (r *Repository) DeletePublisher(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "publishers", id)
}

// Countries
func (r *Repository) ListCountries(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "countries", "SELECT COUNT(*) FROM series WHERE origin_country_id = ?", filter)
}

func (r *Repository) CreateCountry(ctx context.Context, name string) (*models.Country, error) {
	base, err := r.createNamedMetadata(ctx, "countries", name)
	if err != nil {
		return nil, err
	}
	return &models.Country{MetadataBase: *base}, nil
}

func (r *Repository) UpdateCountry(ctx context.Context, id, name string) (*models.Country, error) {
	base, err := r.updateNamedMetadata(ctx, "countries", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Country{MetadataBase: *base}, nil
}

func (r *Repository) SetCountryVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "countries", id, visible)
}

func (r *Repository) DeleteCountry(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "countries", id)
}

// Translators
func (r *Repository) ListTranslators(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	return r.listNamedMetadata(ctx, "translators", "SELECT COUNT(*) FROM series_translators WHERE translator_id = ?", filter)
}

func (r *Repository) CreateTranslator(ctx context.Context, name string) (*models.Translator, error) {
	base, err := r.createNamedMetadata(ctx, "translators", name)
	if err != nil {
		return nil, err
	}
	return &models.Translator{MetadataBase: *base}, nil
}

func (r *Repository) UpdateTranslator(ctx context.Context, id, name string) (*models.Translator, error) {
	base, err := r.updateNamedMetadata(ctx, "translators", id, name)
	if err != nil {
		return nil, err
	}
	return &models.Translator{MetadataBase: *base}, nil
}

func (r *Repository) SetTranslatorVisibility(ctx context.Context, id string, visible bool) error {
	return r.setNamedMetadataVisibility(ctx, "translators", id, visible)
}

func (r *Repository) DeleteTranslator(ctx context.Context, id string) error {
	return r.deleteNamedMetadata(ctx, "translators", id)
}

// Content formats
func (r *Repository) ListContentFormats(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.ContentFormat{})
	if filter.VisibleOnly {
		q = q.Where("is_visible = true")
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("lower(name) LIKE ? OR lower(code) LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	q = q.Order("sort_order asc, name asc")
	if filter.Limit > 0 {
		q = q.Limit(filter.Limit).Offset(filter.Offset)
	}
	rows := make([]models.ContentFormat, 0)
	if err := q.Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	items := make([]MetadataItem, 0, len(rows))
	for _, row := range rows {
		var usage int64
		_ = r.db.WithContext(ctx).Model(&models.Series{}).Where("format = ? AND is_deleted = false", row.Code).Count(&usage).Error
		items = append(items, MetadataItem{
			ID:         row.Code,
			Code:       row.Code,
			Name:       row.Name,
			Slug:       row.Slug,
			SortOrder:  row.SortOrder,
			IsVisible:  row.IsVisible,
			UsageCount: usage,
			CreatedAt:  row.CreatedAt,
			UpdatedAt:  row.UpdatedAt,
		})
	}
	return items, total, nil
}

func (r *Repository) UpdateContentFormat(ctx context.Context, code, name string, sortOrder int) (*models.ContentFormat, error) {
	var item models.ContentFormat
	if err := r.db.WithContext(ctx).Where("code = ?", code).First(&item).Error; err != nil {
		return nil, err
	}
	updates := map[string]any{
		"name":       strings.TrimSpace(name),
		"sort_order": sortOrder,
		"updated_at": time.Now(),
	}
	if err := r.db.WithContext(ctx).Model(&item).Updates(updates).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Where("code = ?", code).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) SetContentFormatVisibility(ctx context.Context, code string, visible bool) error {
	return r.db.WithContext(ctx).Model(&models.ContentFormat{}).Where("code = ?", code).
		Updates(map[string]any{"is_visible": visible, "updated_at": time.Now()}).Error
}

func (r *Repository) DeleteContentFormat(ctx context.Context, code string) error {
	return r.db.WithContext(ctx).Where("code = ?", code).Delete(&models.ContentFormat{}).Error
}

// Age ratings
func (r *Repository) ListAgeRatings(ctx context.Context, filter MetadataListFilter) ([]MetadataItem, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.AgeRating{})
	if filter.VisibleOnly {
		q = q.Where("is_visible = true")
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("lower(name) LIKE ? OR lower(code) LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	q = q.Order("sort_order asc, name asc")
	if filter.Limit > 0 {
		q = q.Limit(filter.Limit).Offset(filter.Offset)
	}
	rows := make([]models.AgeRating, 0)
	if err := q.Find(&rows).Error; err != nil {
		return nil, 0, err
	}
	items := make([]MetadataItem, 0, len(rows))
	for _, row := range rows {
		var usage int64
		_ = r.db.WithContext(ctx).Model(&models.Series{}).Where("age_rating = ? AND is_deleted = false", row.Code).Count(&usage).Error
		items = append(items, MetadataItem{
			ID:          row.Code,
			Code:        row.Code,
			Name:        row.Name,
			Description: row.Description,
			MinAge:      row.MinAge,
			SortOrder:   row.SortOrder,
			IsVisible:   row.IsVisible,
			UsageCount:  usage,
			CreatedAt:   row.CreatedAt,
			UpdatedAt:   row.UpdatedAt,
		})
	}
	return items, total, nil
}

func (r *Repository) UpdateAgeRating(ctx context.Context, code, name, description string, minAge *int, sortOrder int) (*models.AgeRating, error) {
	var item models.AgeRating
	if err := r.db.WithContext(ctx).Where("code = ?", code).First(&item).Error; err != nil {
		return nil, err
	}
	updates := map[string]any{
		"name":        strings.TrimSpace(name),
		"description": strings.TrimSpace(description),
		"min_age":     minAge,
		"sort_order":  sortOrder,
		"updated_at":  time.Now(),
	}
	if err := r.db.WithContext(ctx).Model(&item).Updates(updates).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Where("code = ?", code).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) SetAgeRatingVisibility(ctx context.Context, code string, visible bool) error {
	return r.db.WithContext(ctx).Model(&models.AgeRating{}).Where("code = ?", code).
		Updates(map[string]any{"is_visible": visible, "updated_at": time.Now()}).Error
}

func (r *Repository) DeleteAgeRating(ctx context.Context, code string) error {
	return r.db.WithContext(ctx).Where("code = ?", code).Delete(&models.AgeRating{}).Error
}

func (r *Repository) syncSeriesTranslators(ctx context.Context, seriesID string, translatorIDs []string) error {
	if err := r.db.WithContext(ctx).Exec("DELETE FROM series_translators WHERE series_id = ?", seriesID).Error; err != nil {
		return err
	}
	for _, tid := range translatorIDs {
		if tid == "" {
			continue
		}
		if err := r.db.WithContext(ctx).Exec(
			"INSERT INTO series_translators (series_id, translator_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
			seriesID, tid,
		).Error; err != nil {
			return err
		}
	}
	return nil
}

func (r *Repository) loadSeriesTranslatorIDs(ctx context.Context, seriesID string) []string {
	var ids []string
	r.db.WithContext(ctx).Table("series_translators").Where("series_id = ?", seriesID).Pluck("translator_id", &ids)
	return ids
}

func (r *Repository) resolveAuthorPublisherNames(ctx context.Context, s *models.Series) error {
	return r.ResolveSeriesMetadataNames(ctx, s)
}

func (r *Repository) ResolveSeriesMetadataNames(ctx context.Context, s *models.Series) error {
	if s.AuthorID != nil && *s.AuthorID != "" {
		var author models.Author
		if err := r.db.WithContext(ctx).Where("id = ?", *s.AuthorID).First(&author).Error; err == nil {
			s.Author = author.Name
		}
	}
	if s.PublisherID != nil && *s.PublisherID != "" {
		var publisher models.Publisher
		if err := r.db.WithContext(ctx).Where("id = ?", *s.PublisherID).First(&publisher).Error; err == nil {
			s.Publisher = publisher.Name
		}
	}
	return nil
}
