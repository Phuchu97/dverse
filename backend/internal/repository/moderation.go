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

type ModerationListFilter struct {
	Search     string
	Status     string
	EntityType string
	Limit      int
	Offset     int
}

type ReportListItem struct {
	models.Report
	ReporterName  string `json:"reporterName"`
	ReporterEmail string `json:"reporterEmail"`
	EntityLabel   string `json:"entityLabel,omitempty"`
}

type ForbiddenWordListFilter struct {
	Search string
	Active *bool
	Limit  int
	Offset int
}

func (r *Repository) ListReports(ctx context.Context, filter ModerationListFilter) ([]ReportListItem, int64, error) {
	q := r.db.WithContext(ctx).Table("reports").
		Select(`reports.*,
			COALESCE(NULLIF(users.nickname, ''), users.email, '') AS reporter_name,
			COALESCE(users.email, '') AS reporter_email`).
		Joins("LEFT JOIN users ON users.id = reports.user_id")

	if filter.Status != "" {
		q = q.Where("reports.status = ?", filter.Status)
	}
	if filter.EntityType != "" {
		q = q.Where("reports.entity_type = ?", filter.EntityType)
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where(
			"LOWER(reports.reason) LIKE ? OR LOWER(reports.details) LIKE ? OR LOWER(COALESCE(users.email, '')) LIKE ? OR LOWER(COALESCE(users.nickname, '')) LIKE ?",
			like, like, like, like,
		)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 50
	}
	offset := filter.Offset
	if offset < 0 {
		offset = 0
	}

	type row struct {
		models.Report
		ReporterName  string `gorm:"column:reporter_name"`
		ReporterEmail string `gorm:"column:reporter_email"`
	}

	var rows []row
	err := q.Order("reports.created_at DESC").
		Limit(limit).
		Offset(offset).
		Scan(&rows).Error
	if err != nil {
		return nil, 0, err
	}

	items := make([]ReportListItem, len(rows))
	for i, row := range rows {
		items[i] = ReportListItem{
			Report:        row.Report,
			ReporterName:  row.ReporterName,
			ReporterEmail: row.ReporterEmail,
		}
		items[i].EntityLabel = r.resolveReportEntityLabel(ctx, row.EntityType, row.EntityID)
	}
	return items, total, nil
}

func (r *Repository) GetReport(ctx context.Context, id string) (*ReportListItem, error) {
	type row struct {
		models.Report
		ReporterName  string `gorm:"column:reporter_name"`
		ReporterEmail string `gorm:"column:reporter_email"`
	}
	var result row
	err := r.db.WithContext(ctx).Table("reports").
		Select(`reports.*,
			COALESCE(NULLIF(users.nickname, ''), users.email, '') AS reporter_name,
			COALESCE(users.email, '') AS reporter_email`).
		Joins("LEFT JOIN users ON users.id = reports.user_id").
		Where("reports.id = ?", id).
		Scan(&result).Error
	if err != nil {
		return nil, err
	}
	if result.ID == "" {
		return nil, gorm.ErrRecordNotFound
	}
	item := &ReportListItem{
		Report:        result.Report,
		ReporterName:  result.ReporterName,
		ReporterEmail: result.ReporterEmail,
	}
	item.EntityLabel = r.resolveReportEntityLabel(ctx, result.EntityType, result.EntityID)
	return item, nil
}

func (r *Repository) resolveReportEntityLabel(ctx context.Context, entityType, entityID string) string {
	switch entityType {
	case "comment":
		var content string
		if err := r.db.WithContext(ctx).Model(&models.Comment{}).
			Select("content").Where("id = ?", entityID).Scan(&content).Error; err == nil && content != "" {
			content = strings.TrimSpace(content)
			if len(content) > 120 {
				content = content[:117] + "..."
			}
			return content
		}
	case "series":
		var title string
		if err := r.db.WithContext(ctx).Model(&models.Series{}).
			Select("title").Where("id = ?", entityID).Scan(&title).Error; err == nil && title != "" {
			return title
		}
	case "chapter":
		var row struct {
			ChapterNumber int
			SeriesTitle   string
		}
		err := r.db.WithContext(ctx).Table("chapters").
			Select("chapters.chapter_number, series.title AS series_title").
			Joins("JOIN series ON series.id = chapters.series_id").
			Where("chapters.id = ?", entityID).
			Scan(&row).Error
		if err == nil && row.SeriesTitle != "" {
			return fmt.Sprintf("%s — Ch. %d", row.SeriesTitle, row.ChapterNumber)
		}
	}
	return ""
}

func (r *Repository) PatchReport(ctx context.Context, id string, status string, adminNotes string, reviewedBy string) (*models.Report, error) {
	now := time.Now()
	updates := map[string]any{
		"status":      status,
		"admin_notes": adminNotes,
		"reviewed_by": reviewedBy,
		"reviewed_at": now,
	}
	res := r.db.WithContext(ctx).Model(&models.Report{}).Where("id = ?", id).Updates(updates)
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, gorm.ErrRecordNotFound
	}
	var report models.Report
	if err := r.db.WithContext(ctx).First(&report, "id = ?", id).Error; err != nil {
		return nil, err
	}
	return &report, nil
}

func (r *Repository) ListForbiddenWords(ctx context.Context, filter ForbiddenWordListFilter) ([]models.ForbiddenWord, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.ForbiddenWord{})
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("LOWER(word) LIKE ?", like)
	}
	if filter.Active != nil {
		q = q.Where("is_active = ?", *filter.Active)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 50
	}
	offset := filter.Offset
	if offset < 0 {
		offset = 0
	}

	var items []models.ForbiddenWord
	err := q.Order("LOWER(word) ASC").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) CreateForbiddenWord(ctx context.Context, item *models.ForbiddenWord) error {
	if item.ID == "" {
		item.ID = uuid.New().String()
	}
	item.Word = strings.TrimSpace(item.Word)
	if item.Word == "" {
		return gorm.ErrInvalidData
	}
	item.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(item).Error
}

func (r *Repository) UpdateForbiddenWord(ctx context.Context, id string, word string, isActive bool) error {
	word = strings.TrimSpace(word)
	if word == "" {
		return gorm.ErrInvalidData
	}
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.ForbiddenWord{}).Where("id = ?", id).
		Updates(map[string]any{
			"word":       word,
			"is_active":  isActive,
			"updated_at": now,
		}).Error
}

func (r *Repository) DeleteForbiddenWord(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Where("id = ?", id).Delete(&models.ForbiddenWord{}).Error
}

func (r *Repository) ImportForbiddenWords(ctx context.Context, words []string) (int, error) {
	inserted := 0
	for _, raw := range words {
		word := strings.TrimSpace(raw)
		if word == "" {
			continue
		}
		var existing models.ForbiddenWord
		findErr := r.db.WithContext(ctx).
			Where("LOWER(word) = LOWER(?)", word).
			First(&existing).Error
		if findErr == nil {
			continue
		}
		if findErr != gorm.ErrRecordNotFound {
			return inserted, findErr
		}
		item := &models.ForbiddenWord{
			ID:       uuid.New().String(),
			Word:     word,
			IsActive: true,
		}
		if err := r.CreateForbiddenWord(ctx, item); err != nil {
			return inserted, err
		}
		inserted++
	}
	return inserted, nil
}

func (r *Repository) ListActiveForbiddenWordStrings(ctx context.Context) ([]string, error) {
	var words []string
	err := r.db.WithContext(ctx).Model(&models.ForbiddenWord{}).
		Where("is_active = ?", true).
		Order("LENGTH(word) DESC").
		Pluck("word", &words).Error
	return words, err
}
