package repository

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func (r *Repository) CreateLoginLog(ctx context.Context, log *models.CmsLoginLog) error {
	if log.ID == "" {
		log.ID = uuid.New().String()
	}
	log.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(log).Error
}

func (r *Repository) CreateAuditLog(ctx context.Context, entityType, entityID, action string, actorID *string, payload any) error {
	var raw []byte
	if payload != nil {
		raw, _ = json.Marshal(payload)
	}
	log := models.AuditLog{
		ID: uuid.New().String(), EntityType: entityType, EntityID: entityID,
		Action: action, ActorID: actorID, Payload: raw, CreatedAt: time.Now(),
	}
	return r.db.WithContext(ctx).Create(&log).Error
}

func (r *Repository) ListAuditLogs(ctx context.Context, entityType, entityID string, limit int) ([]models.AuditLog, error) {
	if limit <= 0 {
		limit = 50
	}
	var items []models.AuditLog
	err := r.db.WithContext(ctx).Where("entity_type = ? AND entity_id = ?", entityType, entityID).
		Order("created_at desc").Limit(limit).Find(&items).Error
	return items, err
}

type CPFilter struct {
	Status       string
	Search       string
	ContactEmail string
	DateFrom     *time.Time
	DateTo       *time.Time
	Limit        int
	Offset       int
}

func (r *Repository) ListContentProvidersFiltered(ctx context.Context, cpFilter []string, f CPFilter) ([]models.ContentProvider, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.ContentProvider{})
	if len(cpFilter) > 0 {
		q = q.Where("id IN ?", cpFilter)
	}
	if f.Status != "" {
		q = q.Where("status = ?", f.Status)
	}
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(name) LIKE ? OR LOWER(contact_email) LIKE ?", like, like)
	}
	if f.ContactEmail != "" {
		like := "%" + strings.ToLower(f.ContactEmail) + "%"
		q = q.Where("LOWER(contact_email) LIKE ?", like)
	}
	if f.DateFrom != nil {
		q = q.Where("created_at >= ?", *f.DateFrom)
	}
	if f.DateTo != nil {
		q = q.Where("created_at <= ?", *f.DateTo)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if f.Limit <= 0 {
		f.Limit = 20
	}
	var items []models.ContentProvider
	err := q.Order("created_at desc").Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	return items, total, err
}

type CPSummary struct {
	SeriesCount     int64 `json:"seriesCount"`
	ChapterCount    int64 `json:"chapterCount"`
	PublishedCount  int64 `json:"publishedCount"`
	PendingCount    int64 `json:"pendingCount"`
	StorageBytesEst int64 `json:"storageBytesEst"`
}

func (r *Repository) GetCPSummary(ctx context.Context, cpID string) (*CPSummary, error) {
	var s CPSummary
	r.db.WithContext(ctx).Model(&models.Series{}).Where("content_provider_id = ? AND is_deleted = false", cpID).Count(&s.SeriesCount)
	r.db.WithContext(ctx).Model(&models.Chapter{}).
		Joins("JOIN series ON series.id = chapters.series_id").
		Where("series.content_provider_id = ? AND chapters.is_deleted = false", cpID).Count(&s.ChapterCount)
	r.db.WithContext(ctx).Model(&models.Chapter{}).
		Joins("JOIN series ON series.id = chapters.series_id").
		Where("series.content_provider_id = ? AND chapters.status = 'published' AND chapters.is_deleted = false", cpID).Count(&s.PublishedCount)
	r.db.WithContext(ctx).Model(&models.Chapter{}).
		Joins("JOIN series ON series.id = chapters.series_id").
		Where("series.content_provider_id = ? AND chapters.status = 'pending_review' AND chapters.is_deleted = false", cpID).Count(&s.PendingCount)
	return &s, nil
}

func (r *Repository) UpdateCPStatus(ctx context.Context, id, status string) error {
	return r.db.WithContext(ctx).Model(&models.ContentProvider{}).Where("id = ?", id).Update("status", status).Error
}

func (r *Repository) UpdateCmsUser(ctx context.Context, user *models.CmsUser) error {
	return r.db.WithContext(ctx).Save(user).Error
}

func (r *Repository) UpdateCmsUserStatus(ctx context.Context, id, status string) error {
	return r.db.WithContext(ctx).Model(&models.CmsUser{}).Where("id = ?", id).Update("status", status).Error
}

func (r *Repository) UpdateCmsUserPassword(ctx context.Context, id, hash string) error {
	return r.db.WithContext(ctx).Model(&models.CmsUser{}).Where("id = ?", id).Update("password_hash", hash).Error
}

func (r *Repository) CreateRole(ctx context.Context, role *models.Role) error {
	if role.ID == "" {
		role.ID = uuid.New().String()
	}
	role.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(role).Error
}

func (r *Repository) DeleteRole(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&models.Role{}, "id = ?", id).Error
}

func (r *Repository) PatchSeries(ctx context.Context, id string, updates map[string]any) error {
	updates["updated_at"] = time.Now()
	return r.db.WithContext(ctx).Model(&models.Series{}).Where("id = ?", id).Updates(updates).Error
}

func (r *Repository) UnarchiveSeries(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Model(&models.Series{}).Where("id = ?", id).Update("is_archived", false).Error
}

func (r *Repository) GetRole(ctx context.Context, id string) (*models.Role, error) {
	var role models.Role
	err := r.db.WithContext(ctx).First(&role, "id = ?", id).Error
	return &role, err
}

func (r *Repository) DuplicateSeries(ctx context.Context, sourceID string) (*models.Series, error) {
	src, err := r.GetSeries(ctx, sourceID)
	if err != nil {
		return nil, err
	}
	dup := *src
	dup.ID = uuid.New().String()
	dup.Slug = src.Slug + "-copy-" + dup.ID[:8]
	dup.TitleVN = src.TitleVN + " (Copy)"
	dup.IsArchived = false
	dup.IsDeleted = false
	dup.CreatedAt = time.Now()
	dup.UpdatedAt = nil
	dup.GenreIDs = append([]string(nil), src.GenreIDs...)
	dup.TropeIDs = append([]string(nil), src.TropeIDs...)
	dup.MoodIDs = append([]string(nil), src.MoodIDs...)
	if err := r.CreateSeries(ctx, &dup); err != nil {
		return nil, err
	}
	if dup.Type == "oneshot" {
		titleVN := dup.TitleVN
		chapters, _, _ := r.ListChaptersBySeries(ctx, sourceID, 1, 0)
		if len(chapters) > 0 && chapters[0].TitleVN != "" {
			titleVN = chapters[0].TitleVN
		}
		ch := &models.Chapter{
			SeriesID:      dup.ID,
			TitleVN:       titleVN,
			ChapterNumber: 1,
			Format:        dup.Format,
			Status:        "draft",
			UnlockType:    "free",
		}
		if err := r.CreateChapter(ctx, ch); err != nil {
			return nil, err
		}
	}
	_ = r.CopySeriesRelated(ctx, sourceID, dup.ID)
	return &dup, nil
}

func (r *Repository) GetRolePermissionsMap(ctx context.Context) (map[string][]string, error) {
	type row struct {
		RoleID       string
		PermissionID string
	}
	var rows []row
	if err := r.db.WithContext(ctx).Table("role_permissions").
		Select("role_id, permission_id").Scan(&rows).Error; err != nil {
		return nil, err
	}
	m := make(map[string][]string)
	for _, row := range rows {
		m[row.RoleID] = append(m[row.RoleID], row.PermissionID)
	}
	return m, nil
}

func (r *Repository) UpdateRole(ctx context.Context, role *models.Role) error {
	return r.db.WithContext(ctx).Model(role).Updates(map[string]any{
		"name": role.Name, "is_custom": role.IsCustom,
	}).Error
}

func (r *Repository) GetCmsUserCPIDs(ctx context.Context, cmsUserID string) ([]string, error) {
	return r.GetCPIDsForCmsUser(ctx, cmsUserID)
}

func (r *Repository) ListSeriesForExport(ctx context.Context, cpFilter []string) ([]models.Series, error) {
	q := r.db.WithContext(ctx).Where("is_deleted = false").Order("title_vn asc")
	if len(cpFilter) > 0 {
		q = q.Where("content_provider_id IN ?", cpFilter)
	}
	var items []models.Series
	return items, q.Find(&items).Error
}

func (r *Repository) ListContentProvidersForExport(ctx context.Context, cpFilter []string) ([]models.ContentProvider, error) {
	items, _, err := r.ListContentProvidersFiltered(ctx, cpFilter, CPFilter{Limit: 10000})
	return items, err
}

func (r *Repository) GetCPStorageStats(ctx context.Context, cpID string) (int64, int64, error) {
	var pageCount int64
	var sizeKb int64
	r.db.WithContext(ctx).Model(&models.ChapterPage{}).
		Joins("JOIN chapters ON chapters.id = chapter_pages.chapter_id").
		Joins("JOIN series ON series.id = chapters.series_id").
		Where("series.content_provider_id = ? AND chapters.is_deleted = false", cpID).
		Count(&pageCount)
	r.db.WithContext(ctx).Model(&models.ChapterPage{}).
		Select("COALESCE(SUM(file_size_kb), 0)").
		Joins("JOIN chapters ON chapters.id = chapter_pages.chapter_id").
		Joins("JOIN series ON series.id = chapters.series_id").
		Where("series.content_provider_id = ? AND chapters.is_deleted = false", cpID).
		Scan(&sizeKb)
	return pageCount, sizeKb, nil
}

func (r *Repository) SyncSeriesRelated(ctx context.Context, seriesID string, relatedIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("DELETE FROM series_related WHERE series_id = ?", seriesID).Error; err != nil {
			return err
		}
		for _, rid := range relatedIDs {
			if rid == seriesID {
				continue
			}
			if err := tx.Exec("INSERT INTO series_related (series_id, related_series_id) VALUES (?, ?) ON CONFLICT DO NOTHING", seriesID, rid).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

type ChapterListFilter struct {
	SeriesID  string
	CPIDs     []string
	Statuses  []string
	Format    string
	Search    string
	DateFrom  *time.Time
	DateTo    *time.Time
	Limit     int
	Offset    int
}

func (r *Repository) ListChapters(ctx context.Context, f ChapterListFilter) ([]models.Chapter, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Chapter{}).Where("chapters.is_deleted = false")
	if f.SeriesID != "" {
		q = q.Where("chapters.series_id = ?", f.SeriesID)
	}
	if len(f.CPIDs) > 0 || f.Format != "" || f.Search != "" {
		q = q.Joins("JOIN series ON series.id = chapters.series_id")
	}
	if len(f.CPIDs) > 0 {
		q = q.Where("series.content_provider_id IN ?", f.CPIDs)
	}
	if len(f.Statuses) > 0 {
		q = q.Where("chapters.status IN ?", f.Statuses)
	}
	if f.Format != "" {
		q = q.Where("chapters.format = ?", f.Format)
	}
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(chapters.title_vn) LIKE ? OR CAST(chapters.chapter_number AS TEXT) LIKE ?", like, like)
	}
	if f.DateFrom != nil {
		q = q.Where("chapters.created_at >= ?", f.DateFrom)
	}
	if f.DateTo != nil {
		q = q.Where("chapters.created_at <= ?", f.DateTo)
	}
	var total int64
	q.Count(&total)
	if f.Limit <= 0 {
		f.Limit = 20
	}
	var items []models.Chapter
	order := "chapters.created_at desc"
	if f.SeriesID != "" {
		order = "chapters.chapter_number asc"
	}
	err := q.Order(order).Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) PatchChapter(ctx context.Context, id string, updates map[string]any) error {
	updates["updated_at"] = time.Now()
	return r.db.WithContext(ctx).Model(&models.Chapter{}).Where("id = ?", id).Updates(updates).Error
}

func (r *Repository) GetChapterPage(ctx context.Context, chapterID, pageID string) (*models.ChapterPage, error) {
	var p models.ChapterPage
	err := r.db.WithContext(ctx).First(&p, "id = ? AND chapter_id = ?", pageID, chapterID).Error
	return &p, err
}

func (r *Repository) ListChapterApprovalLogs(ctx context.Context, chapterID string) ([]models.ChapterApprovalLog, error) {
	var items []models.ChapterApprovalLog
	err := r.db.WithContext(ctx).Where("chapter_id = ?", chapterID).Order("created_at desc").Find(&items).Error
	return items, err
}

func (r *Repository) CreateChapterVersion(ctx context.Context, v *models.ChapterVersion) error {
	if v.ID == "" {
		v.ID = uuid.New().String()
	}
	v.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(v).Error
}

func (r *Repository) ListScheduledChaptersDue(ctx context.Context, now time.Time) ([]models.Chapter, error) {
	var items []models.Chapter
	err := r.db.WithContext(ctx).Where("status = 'scheduled' AND scheduled_at <= ? AND is_deleted = false", now).Find(&items).Error
	return items, err
}

func (r *Repository) UpsertChapterTextContent(ctx context.Context, chapterID, content string) error {
	var existing models.ChapterTextContent
	err := r.db.WithContext(ctx).Where("chapter_id = ?", chapterID).First(&existing).Error
	if err == gorm.ErrRecordNotFound {
		return r.db.WithContext(ctx).Create(&models.ChapterTextContent{
			ID: uuid.New().String(), ChapterID: chapterID, Content: content,
		}).Error
	}
	if err != nil {
		return err
	}
	return r.db.WithContext(ctx).Model(&existing).Update("content", content).Error
}

func (r *Repository) GetChapterTextContent(ctx context.Context, chapterID string) (*models.ChapterTextContent, error) {
	var t models.ChapterTextContent
	err := r.db.WithContext(ctx).Where("chapter_id = ?", chapterID).First(&t).Error
	return &t, err
}

func (r *Repository) UpsertChapterFile(ctx context.Context, f *models.ChapterFile) error {
	var existing models.ChapterFile
	err := r.db.WithContext(ctx).Where("chapter_id = ?", f.ChapterID).First(&existing).Error
	if err == gorm.ErrRecordNotFound {
		if f.ID == "" {
			f.ID = uuid.New().String()
		}
		return r.db.WithContext(ctx).Create(f).Error
	}
	if err != nil {
		return err
	}
	f.ID = existing.ID
	return r.db.WithContext(ctx).Save(f).Error
}

func (r *Repository) GetChapterFile(ctx context.Context, chapterID string) (*models.ChapterFile, error) {
	var f models.ChapterFile
	err := r.db.WithContext(ctx).Where("chapter_id = ?", chapterID).First(&f).Error
	return &f, err
}

func (r *Repository) SlugExists(ctx context.Context, slug, excludeID string) (bool, error) {
	q := r.db.WithContext(ctx).Model(&models.Series{}).Where("slug = ? AND is_deleted = false", slug)
	if excludeID != "" {
		q = q.Where("id <> ?", excludeID)
	}
	var count int64
	err := q.Count(&count).Error
	return count > 0, err
}

func (r *Repository) ListSeriesForExportFiltered(ctx context.Context, f SeriesFilter) ([]models.Series, error) {
	f.Limit = 10000
	f.Offset = 0
	items, _, err := r.ListSeries(ctx, f)
	return items, err
}

func (r *Repository) GetSeriesRelatedIDs(ctx context.Context, seriesID string) ([]string, error) {
	var ids []string
	err := r.db.WithContext(ctx).Table("series_related").
		Where("series_id = ?", seriesID).
		Pluck("related_series_id", &ids).Error
	return ids, err
}

func (r *Repository) GetSeriesRelated(ctx context.Context, seriesID string) ([]models.Series, error) {
	ids, err := r.GetSeriesRelatedIDs(ctx, seriesID)
	if err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return []models.Series{}, nil
	}
	var items []models.Series
	err = r.db.WithContext(ctx).Where("id IN ? AND is_deleted = false", ids).Find(&items).Error
	return items, err
}

type SeriesSummary struct {
	ChapterCount   int64 `json:"chapterCount"`
	PublishedCount int64 `json:"publishedCount"`
	PageCount      int64 `json:"pageCount"`
	StorageKb      int64 `json:"storageKb"`
}

func (r *Repository) GetSeriesSummary(ctx context.Context, seriesID string) (*SeriesSummary, error) {
	var summary SeriesSummary
	r.db.WithContext(ctx).Model(&models.Chapter{}).Where("series_id = ? AND is_deleted = false", seriesID).Count(&summary.ChapterCount)
	r.db.WithContext(ctx).Model(&models.Chapter{}).Where("series_id = ? AND status = 'published' AND is_deleted = false", seriesID).Count(&summary.PublishedCount)
	r.db.WithContext(ctx).Model(&models.ChapterPage{}).
		Joins("JOIN chapters ON chapters.id = chapter_pages.chapter_id").
		Where("chapters.series_id = ? AND chapters.is_deleted = false", seriesID).Count(&summary.PageCount)
	r.db.WithContext(ctx).Model(&models.ChapterPage{}).
		Select("COALESCE(SUM(chapter_pages.file_size_kb), 0)").
		Joins("JOIN chapters ON chapters.id = chapter_pages.chapter_id").
		Where("chapters.series_id = ? AND chapters.is_deleted = false", seriesID).Scan(&summary.StorageKb)
	return &summary, nil
}

func (r *Repository) GetSeriesStorageStats(ctx context.Context, seriesID string) (pageCount, storageKb int64, err error) {
	summary, err := r.GetSeriesSummary(ctx, seriesID)
	if err != nil {
		return 0, 0, err
	}
	return summary.PageCount, summary.StorageKb, nil
}

func (r *Repository) SoftDeleteChapter(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Model(&models.Chapter{}).Where("id = ?", id).Update("is_deleted", true).Error
}

func (r *Repository) ReorderChaptersInSeries(ctx context.Context, seriesID string, chapterIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Two-phase update avoids UNIQUE (series_id, chapter_number, volume_number) conflicts when swapping.
		offset := len(chapterIDs) + 1000
		for i, cid := range chapterIDs {
			if err := tx.Model(&models.Chapter{}).Where("id = ? AND series_id = ?", cid, seriesID).
				Update("chapter_number", i+1+offset).Error; err != nil {
				return err
			}
		}
		for i, cid := range chapterIDs {
			if err := tx.Model(&models.Chapter{}).Where("id = ? AND series_id = ?", cid, seriesID).
				Update("chapter_number", i+1).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) NextChapterVersionNo(ctx context.Context, chapterID string) (int, error) {
	var maxNo int
	err := r.db.WithContext(ctx).Model(&models.ChapterVersion{}).
		Where("chapter_id = ?", chapterID).
		Select("COALESCE(MAX(version_no), 0)").
		Scan(&maxNo).Error
	return maxNo + 1, err
}

func (r *Repository) ListChapterVersions(ctx context.Context, chapterID string) ([]models.ChapterVersion, error) {
	var items []models.ChapterVersion
	err := r.db.WithContext(ctx).Where("chapter_id = ?", chapterID).Order("version_no desc").Find(&items).Error
	return items, err
}

func (r *Repository) UpdateSeriesTaxonomy(ctx context.Context, seriesID string, genreIDs, tropeIDs, moodIDs []string) error {
	s, err := r.GetSeries(ctx, seriesID)
	if err != nil {
		return err
	}
	s.GenreIDs = genreIDs
	s.TropeIDs = tropeIDs
	s.MoodIDs = moodIDs
	return r.UpdateSeries(ctx, s)
}

func (r *Repository) SetFirstChapterPublishedAt(ctx context.Context, seriesID string, t time.Time) error {
	return r.db.WithContext(ctx).Model(&models.Series{}).
		Where("id = ? AND first_chapter_published_at IS NULL", seriesID).
		Update("first_chapter_published_at", t).Error
}

func (r *Repository) CopySeriesRelated(ctx context.Context, fromID, toID string) error {
	ids, err := r.GetSeriesRelatedIDs(ctx, fromID)
	if err != nil {
		return err
	}
	return r.SyncSeriesRelated(ctx, toID, ids)
}

func (r *Repository) CountPublishedChapters(ctx context.Context, seriesID string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&models.Chapter{}).
		Where("series_id = ? AND status = 'published' AND is_deleted = false", seriesID).
		Count(&count).Error
	return count, err
}
