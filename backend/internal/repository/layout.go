package repository

import (
	"context"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

const contactSettingsID = "00000000-0000-0000-0000-000000000016"

type LayoutListFilter struct {
	Search      string
	VisibleOnly bool
	Position    string
	Platform    string
	Limit       int
	Offset      int
}

func (r *Repository) ListBanners(ctx context.Context, filter LayoutListFilter) ([]models.Banner, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Banner{})
	if filter.VisibleOnly {
		q = q.Where("is_visible = true")
	}
	if filter.Position != "" {
		q = q.Where("position = ?", filter.Position)
	}
	if filter.Platform != "" {
		q = q.Where("platform IN ?", []string{filter.Platform, "all"})
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("lower(title) LIKE ? OR lower(subtitle) LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	q = q.Order("sort_order asc, created_at desc")
	if filter.Limit > 0 {
		q = q.Limit(filter.Limit).Offset(filter.Offset)
	}
	items := make([]models.Banner, 0)
	if err := q.Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *Repository) ListActiveBanners(ctx context.Context, position, platform string) ([]models.Banner, error) {
	now := time.Now()
	q := r.db.WithContext(ctx).Model(&models.Banner{}).
		Where("is_visible = true AND position = ?", position).
		Where("platform IN ?", []string{platform, "all"}).
		Where("(starts_at IS NULL OR starts_at <= ?)", now).
		Where("(ends_at IS NULL OR ends_at >= ?)", now).
		Order("sort_order asc, created_at desc")
	items := make([]models.Banner, 0)
	if err := q.Find(&items).Error; err != nil {
		return nil, err
	}
	for i := range items {
		if items[i].SeriesID != nil && *items[i].SeriesID != "" {
			var slug string
			_ = r.db.WithContext(ctx).Model(&models.Series{}).Where("id = ?", *items[i].SeriesID).Pluck("slug", &slug).Error
			items[i].SeriesSlug = slug
		}
	}
	return items, nil
}

func (r *Repository) GetBanner(ctx context.Context, id string) (*models.Banner, error) {
	var item models.Banner
	if err := r.db.WithContext(ctx).Where("id = ?", id).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) CreateBanner(ctx context.Context, item *models.Banner) error {
	if item.ID == "" {
		item.ID = uuid.New().String()
	}
	now := time.Now()
	item.CreatedAt = now
	item.UpdatedAt = &now
	return r.db.WithContext(ctx).Create(item).Error
}

func (r *Repository) UpdateBanner(ctx context.Context, id string, updates map[string]any) (*models.Banner, error) {
	now := time.Now()
	updates["updated_at"] = now
	if err := r.db.WithContext(ctx).Model(&models.Banner{}).Where("id = ?", id).Updates(updates).Error; err != nil {
		return nil, err
	}
	return r.GetBanner(ctx, id)
}

func (r *Repository) SetBannerVisibility(ctx context.Context, id string, visible bool) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.Banner{}).Where("id = ?", id).
		Updates(map[string]any{"is_visible": visible, "updated_at": now}).Error
}

func (r *Repository) DeleteBanner(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Where("id = ?", id).Delete(&models.Banner{}).Error
}

func (r *Repository) ReorderBanners(ctx context.Context, bannerIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		offset := len(bannerIDs) + 1000
		for i, id := range bannerIDs {
			if err := tx.Model(&models.Banner{}).Where("id = ?", id).
				Update("sort_order", i+offset).Error; err != nil {
				return err
			}
		}
		now := time.Now()
		for i, id := range bannerIDs {
			if err := tx.Model(&models.Banner{}).Where("id = ?", id).
				Updates(map[string]any{"sort_order": i, "updated_at": now}).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) ListInfoPages(ctx context.Context) ([]models.InfoPage, error) {
	items := make([]models.InfoPage, 0)
	err := r.db.WithContext(ctx).Order("slug asc").Find(&items).Error
	return items, err
}

func (r *Repository) GetInfoPage(ctx context.Context, slug string, visibleOnly bool) (*models.InfoPage, error) {
	var page models.InfoPage
	q := r.db.WithContext(ctx).Where("slug = ?", slug)
	if visibleOnly {
		q = q.Where("is_visible = true")
	}
	if err := q.First(&page).Error; err != nil {
		return nil, err
	}
	return &page, nil
}

func (r *Repository) UpdateInfoPage(ctx context.Context, slug string, updates map[string]any) (*models.InfoPage, error) {
	updates["updated_at"] = time.Now()
	if err := r.db.WithContext(ctx).Model(&models.InfoPage{}).Where("slug = ?", slug).Updates(updates).Error; err != nil {
		return nil, err
	}
	return r.GetInfoPage(ctx, slug, false)
}

func (r *Repository) ListFaqItems(ctx context.Context, filter LayoutListFilter) ([]models.FaqItem, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.FaqItem{})
	if filter.VisibleOnly {
		q = q.Where("is_visible = true")
	}
	if filter.Search != "" {
		like := "%" + strings.ToLower(filter.Search) + "%"
		q = q.Where("lower(question) LIKE ? OR lower(answer) LIKE ?", like, like)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	q = q.Order("sort_order asc, created_at asc")
	if filter.Limit > 0 {
		q = q.Limit(filter.Limit).Offset(filter.Offset)
	}
	items := make([]models.FaqItem, 0)
	if err := q.Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *Repository) CreateFaqItem(ctx context.Context, item *models.FaqItem) error {
	if item.ID == "" {
		item.ID = uuid.New().String()
	}
	now := time.Now()
	item.CreatedAt = now
	item.UpdatedAt = &now
	return r.db.WithContext(ctx).Create(item).Error
}

func (r *Repository) UpdateFaqItem(ctx context.Context, id string, updates map[string]any) (*models.FaqItem, error) {
	now := time.Now()
	updates["updated_at"] = now
	if err := r.db.WithContext(ctx).Model(&models.FaqItem{}).Where("id = ?", id).Updates(updates).Error; err != nil {
		return nil, err
	}
	var item models.FaqItem
	if err := r.db.WithContext(ctx).Where("id = ?", id).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}

func (r *Repository) SetFaqVisibility(ctx context.Context, id string, visible bool) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.FaqItem{}).Where("id = ?", id).
		Updates(map[string]any{"is_visible": visible, "updated_at": now}).Error
}

func (r *Repository) DeleteFaqItem(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Where("id = ?", id).Delete(&models.FaqItem{}).Error
}

func (r *Repository) NextFaqSortOrder(ctx context.Context) (int, error) {
	var max int
	err := r.db.WithContext(ctx).Model(&models.FaqItem{}).
		Select("COALESCE(MAX(sort_order), -1)").Scan(&max).Error
	return max + 1, err
}

func (r *Repository) ReorderFaqItems(ctx context.Context, faqIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		offset := len(faqIDs) + 1000
		for i, id := range faqIDs {
			if err := tx.Model(&models.FaqItem{}).Where("id = ?", id).
				Update("sort_order", i+offset).Error; err != nil {
				return err
			}
		}
		now := time.Now()
		for i, id := range faqIDs {
			if err := tx.Model(&models.FaqItem{}).Where("id = ?", id).
				Updates(map[string]any{"sort_order": i, "updated_at": now}).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) GetContactSettings(ctx context.Context) (*models.ContactSettings, error) {
	var settings models.ContactSettings
	err := r.db.WithContext(ctx).Where("id = ?", contactSettingsID).First(&settings).Error
	if err == gorm.ErrRecordNotFound {
		settings = models.ContactSettings{ID: contactSettingsID, FormEnabled: true, UpdatedAt: time.Now()}
		if createErr := r.db.WithContext(ctx).Create(&settings).Error; createErr != nil {
			return nil, createErr
		}
		return &settings, nil
	}
	if err != nil {
		return nil, err
	}
	return &settings, nil
}

func (r *Repository) UpdateContactSettings(ctx context.Context, updates map[string]any) (*models.ContactSettings, error) {
	if _, err := r.GetContactSettings(ctx); err != nil {
		return nil, err
	}
	updates["updated_at"] = time.Now()
	if err := r.db.WithContext(ctx).Model(&models.ContactSettings{}).Where("id = ?", contactSettingsID).Updates(updates).Error; err != nil {
		return nil, err
	}
	return r.GetContactSettings(ctx)
}

func (r *Repository) CreateContactMessage(ctx context.Context, msg *models.ContactMessage) error {
	if msg.ID == "" {
		msg.ID = uuid.New().String()
	}
	msg.Status = "new"
	msg.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(msg).Error
}

func (r *Repository) ListContactMessages(ctx context.Context, limit, offset int) ([]models.ContactMessage, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.ContactMessage{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if limit <= 0 {
		limit = 50
	}
	items := make([]models.ContactMessage, 0)
	err := q.Order("created_at desc").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) UpdateContactMessageStatus(ctx context.Context, id, status string) error {
	return r.db.WithContext(ctx).Model(&models.ContactMessage{}).Where("id = ?", id).
		Update("status", status).Error
}
