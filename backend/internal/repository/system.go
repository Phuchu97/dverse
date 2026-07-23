package repository

import (
	"context"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const appSettingsID = "00000000-0000-0000-0000-000000000020"

// ---- App settings (9.4) ----

func (r *Repository) GetAppSettings(ctx context.Context) (*models.AppSettings, error) {
	var s models.AppSettings
	err := r.db.WithContext(ctx).First(&s, "id = ?", appSettingsID).Error
	if err == gorm.ErrRecordNotFound {
		s = models.AppSettings{
			ID:            appSettingsID,
			SiteName:      "DVERSE",
			DefaultLocale: "vi",
			FeatureFlags:  map[string]any{},
			UpdatedAt:     time.Now(),
		}
		if err := r.db.WithContext(ctx).Create(&s).Error; err != nil {
			return nil, err
		}
		return &s, nil
	}
	if err != nil {
		return nil, err
	}
	if s.FeatureFlags == nil {
		s.FeatureFlags = map[string]any{}
	}
	return &s, nil
}

func (r *Repository) UpdateAppSettings(ctx context.Context, updates map[string]interface{}) (*models.AppSettings, error) {
	if _, err := r.GetAppSettings(ctx); err != nil {
		return nil, err
	}
	updates["updated_at"] = time.Now()
	if err := r.db.WithContext(ctx).Model(&models.AppSettings{}).
		Where("id = ?", appSettingsID).Updates(updates).Error; err != nil {
		return nil, err
	}
	return r.GetAppSettings(ctx)
}

// ---- Service links (9.3) ----

func (r *Repository) ListServiceLinks(ctx context.Context, visibleOnly bool) ([]models.ServiceLink, error) {
	q := r.db.WithContext(ctx).Model(&models.ServiceLink{})
	if visibleOnly {
		q = q.Where("is_visible = true")
	}
	var items []models.ServiceLink
	err := q.Order("category, sort_order, created_at").Find(&items).Error
	return items, err
}

func (r *Repository) CreateServiceLink(ctx context.Context, l *models.ServiceLink) error {
	if l.ID == "" {
		l.ID = uuid.New().String()
	}
	l.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(l).Error
}

func (r *Repository) UpdateServiceLink(ctx context.Context, id string, updates map[string]interface{}) error {
	updates["updated_at"] = time.Now()
	return r.db.WithContext(ctx).Model(&models.ServiceLink{}).
		Where("id = ?", id).Updates(updates).Error
}

func (r *Repository) DeleteServiceLink(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&models.ServiceLink{}, "id = ?", id).Error
}

func (r *Repository) ReorderServiceLinks(ctx context.Context, ids []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for i, id := range ids {
			if err := tx.Model(&models.ServiceLink{}).
				Where("id = ?", id).Update("sort_order", i).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

// ---- Device tokens (9.1) ----

func (r *Repository) UpsertDeviceToken(ctx context.Context, userID, token, platform string) error {
	now := time.Now()
	t := &models.DeviceToken{
		ID:         uuid.New().String(),
		UserID:     userID,
		Token:      token,
		Platform:   platform,
		LastSeenAt: now,
		CreatedAt:  now,
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "user_id"}, {Name: "token"}},
		DoUpdates: clause.Assignments(map[string]interface{}{
			"last_seen_at": now,
			"platform":     platform,
		}),
	}).Create(t).Error
}

func (r *Repository) DeleteDeviceToken(ctx context.Context, userID, token string) error {
	return r.db.WithContext(ctx).
		Where("user_id = ? AND token = ?", userID, token).
		Delete(&models.DeviceToken{}).Error
}

func (r *Repository) ListDeviceTokensForUsers(ctx context.Context, userIDs []string) ([]string, error) {
	if len(userIDs) == 0 {
		return nil, nil
	}
	var tokens []string
	err := r.db.WithContext(ctx).Model(&models.DeviceToken{}).
		Where("user_id IN ?", userIDs).
		Pluck("token", &tokens).Error
	return tokens, err
}

// DeleteDeviceTokensByValue removes tokens FCM reported as invalid/unregistered.
func (r *Repository) DeleteDeviceTokensByValue(ctx context.Context, tokens []string) error {
	if len(tokens) == 0 {
		return nil
	}
	return r.db.WithContext(ctx).
		Where("token IN ?", tokens).
		Delete(&models.DeviceToken{}).Error
}

// ---- Campaigns (9.1) ----

func (r *Repository) CreateCampaign(ctx context.Context, c *models.NotificationCampaign) error {
	if c.ID == "" {
		c.ID = uuid.New().String()
	}
	c.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(c).Error
}

func (r *Repository) ListCampaigns(ctx context.Context, limit, offset int) ([]models.NotificationCampaign, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.NotificationCampaign{})
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []models.NotificationCampaign
	err := q.Preload("AudienceSeries").
		Order("created_at DESC").
		Limit(limit).Offset(offset).
		Find(&items).Error
	return items, total, err
}

func (r *Repository) GetCampaign(ctx context.Context, id string) (*models.NotificationCampaign, error) {
	var c models.NotificationCampaign
	err := r.db.WithContext(ctx).Preload("AudienceSeries").First(&c, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (r *Repository) UpdateCampaign(ctx context.Context, id string, updates map[string]interface{}) error {
	updates["updated_at"] = time.Now()
	return r.db.WithContext(ctx).Model(&models.NotificationCampaign{}).
		Where("id = ?", id).Updates(updates).Error
}

func (r *Repository) DeleteCampaign(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&models.NotificationCampaign{}, "id = ?", id).Error
}

// ClaimDueCampaigns atomically transitions due scheduled campaigns to 'sending'
// and returns them, so only one worker tick processes each campaign.
func (r *Repository) ClaimDueCampaigns(ctx context.Context, now time.Time) ([]models.NotificationCampaign, error) {
	var claimed []models.NotificationCampaign
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var due []models.NotificationCampaign
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE", Options: "SKIP LOCKED"}).
			Where("status = 'scheduled' AND scheduled_at <= ?", now).
			Find(&due).Error; err != nil {
			return err
		}
		for i := range due {
			if err := tx.Model(&models.NotificationCampaign{}).
				Where("id = ?", due[i].ID).
				Update("status", "sending").Error; err != nil {
				return err
			}
			due[i].Status = "sending"
		}
		claimed = due
		return nil
	})
	return claimed, err
}

// ---- Audience resolution ----

// ResolveCampaignAudience returns target user IDs for a campaign.
func (r *Repository) ResolveCampaignAudience(ctx context.Context, c *models.NotificationCampaign) ([]string, error) {
	var ids []string
	q := r.db.WithContext(ctx).Table("users").Where("status = 'active'")
	switch c.AudienceType {
	case "registered":
		q = q.Where("is_guest = false")
	case "series_followers":
		if c.AudienceSeriesID == nil {
			return nil, nil
		}
		q = q.Where("id IN (SELECT user_id FROM series_follows WHERE series_id = ?)", *c.AudienceSeriesID)
	}
	err := q.Pluck("id", &ids).Error
	return ids, err
}

// ListSeriesFollowerIDsForNotify returns followers of a series who have the
// given notify preference enabled (default true when no settings row exists).
func (r *Repository) ListSeriesFollowerIDsForNotify(ctx context.Context, seriesID, prefColumn string) ([]string, error) {
	var ids []string
	err := r.db.WithContext(ctx).
		Table("series_follows sf").
		Joins("JOIN users u ON u.id = sf.user_id AND u.status = 'active'").
		Joins("LEFT JOIN user_settings us ON us.user_id = sf.user_id").
		Where("sf.series_id = ?", seriesID).
		Where("us.user_id IS NULL OR us."+prefColumn+" = true").
		Pluck("sf.user_id", &ids).Error
	return ids, err
}

// ---- In-app notifications (9.1) ----

func (r *Repository) InsertNotifications(ctx context.Context, items []models.Notification) error {
	if len(items) == 0 {
		return nil
	}
	now := time.Now()
	for i := range items {
		if items[i].ID == "" {
			items[i].ID = uuid.New().String()
		}
		items[i].CreatedAt = now
	}
	return r.db.WithContext(ctx).CreateInBatches(items, 500).Error
}

func (r *Repository) ListNotifications(ctx context.Context, userID string, limit, offset int) ([]models.Notification, int64, int64, error) {
	base := r.db.WithContext(ctx).Model(&models.Notification{}).Where("user_id = ?", userID)
	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, 0, err
	}
	var unread int64
	if err := r.db.WithContext(ctx).Model(&models.Notification{}).
		Where("user_id = ? AND read_at IS NULL", userID).Count(&unread).Error; err != nil {
		return nil, 0, 0, err
	}
	var items []models.Notification
	err := base.Order("created_at DESC").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, unread, err
}

func (r *Repository) MarkNotificationsRead(ctx context.Context, userID string, ids []string) error {
	q := r.db.WithContext(ctx).Model(&models.Notification{}).
		Where("user_id = ? AND read_at IS NULL", userID)
	if len(ids) > 0 {
		q = q.Where("id IN ?", ids)
	}
	return q.Update("read_at", time.Now()).Error
}

// ---- Notification rules (9.1) ----

func (r *Repository) ListNotificationRules(ctx context.Context) ([]models.NotificationRule, error) {
	var items []models.NotificationRule
	err := r.db.WithContext(ctx).Order("event_type").Find(&items).Error
	return items, err
}

func (r *Repository) GetNotificationRule(ctx context.Context, eventType string) (*models.NotificationRule, error) {
	var rule models.NotificationRule
	err := r.db.WithContext(ctx).First(&rule, "event_type = ?", eventType).Error
	if err != nil {
		return nil, err
	}
	return &rule, nil
}

func (r *Repository) GetNotificationRuleByID(ctx context.Context, id string) (*models.NotificationRule, error) {
	var rule models.NotificationRule
	err := r.db.WithContext(ctx).First(&rule, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &rule, nil
}

func (r *Repository) UpdateNotificationRule(ctx context.Context, id string, updates map[string]interface{}) error {
	updates["updated_at"] = time.Now()
	return r.db.WithContext(ctx).Model(&models.NotificationRule{}).
		Where("id = ?", id).Updates(updates).Error
}
