package repository

import (
	"context"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Repository struct {
	db *gorm.DB
}

func New(db *gorm.DB) *Repository {
	return &Repository{db: db}
}

func (r *Repository) GetCmsUserByEmail(ctx context.Context, email string) (*models.CmsUser, error) {
	var user models.CmsUser
	err := r.db.WithContext(ctx).Preload("Role").Where("email = ? AND status = 'active'", email).First(&user).Error
	return &user, err
}

func (r *Repository) GetCmsUserByID(ctx context.Context, id string) (*models.CmsUser, error) {
	var user models.CmsUser
	err := r.db.WithContext(ctx).Preload("Role").Where("id = ?", id).First(&user).Error
	return &user, err
}

func (r *Repository) GetPermissionsByRoleID(ctx context.Context, roleID string) ([]string, error) {
	var codes []string
	err := r.db.WithContext(ctx).Table("permissions").
		Select("permissions.code").
		Joins("JOIN role_permissions ON role_permissions.permission_id = permissions.id").
		Where("role_permissions.role_id = ?", roleID).
		Pluck("code", &codes).Error
	return codes, err
}

func (r *Repository) GetCPIDsForCmsUser(ctx context.Context, cmsUserID string) ([]string, error) {
	var ids []string
	err := r.db.WithContext(ctx).Table("cms_user_cp").
		Where("cms_user_id = ?", cmsUserID).
		Pluck("content_provider_id", &ids).Error
	return ids, err
}

func (r *Repository) ListCmsUserIDsByRoleID(ctx context.Context, roleID string) ([]string, error) {
	var ids []string
	err := r.db.WithContext(ctx).Model(&models.CmsUser{}).
		Where("role_id = ?", roleID).
		Pluck("id", &ids).Error
	return ids, err
}

func (r *Repository) ListContentProviders(ctx context.Context, cpFilter []string) ([]models.ContentProvider, error) {
	var items []models.ContentProvider
	q := r.db.WithContext(ctx).Order("created_at desc")
	if len(cpFilter) > 0 {
		q = q.Where("id IN ?", cpFilter)
	}
	err := q.Find(&items).Error
	return items, err
}

func (r *Repository) GetContentProvider(ctx context.Context, id string) (*models.ContentProvider, error) {
	var cp models.ContentProvider
	err := r.db.WithContext(ctx).First(&cp, "id = ?", id).Error
	return &cp, err
}

func (r *Repository) CreateContentProvider(ctx context.Context, cp *models.ContentProvider) error {
	if cp.ID == "" {
		cp.ID = uuid.New().String()
	}
	return r.db.WithContext(ctx).Create(cp).Error
}

func (r *Repository) UpdateContentProvider(ctx context.Context, cp *models.ContentProvider) error {
	return r.db.WithContext(ctx).Save(cp).Error
}

type SeriesFilter struct {
	CPIDs      []string
	Status     string
	Search     string
	GenreID    string
	GenreIDs   []string
	TropeIDs   []string
	MoodIDs    []string
	Format     string
	DateFrom   *time.Time
	DateTo     *time.Time
	IsArchived *bool
	Sort       string
	Limit      int
	Offset     int
}

func (r *Repository) ListSeries(ctx context.Context, f SeriesFilter) ([]models.Series, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Series{}).Where("series.is_deleted = false")
	if len(f.CPIDs) > 0 {
		q = q.Where("series.content_provider_id IN ?", f.CPIDs)
	}
	if f.Status != "" {
		q = q.Where("series.status = ?", f.Status)
	}
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(series.title_vn) LIKE ? OR LOWER(series.title_en) LIKE ? OR LOWER(series.slug) LIKE ?", like, like, like)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres ON series_genres.series_id = series.id").
			Where("series_genres.genre_id = ?", f.GenreID)
	}
	for _, gid := range f.GenreIDs {
		q = q.Where("EXISTS (SELECT 1 FROM series_genres sg WHERE sg.series_id = series.id AND sg.genre_id = ?)", gid)
	}
	for _, tid := range f.TropeIDs {
		q = q.Where("EXISTS (SELECT 1 FROM series_tropes st WHERE st.series_id = series.id AND st.trope_id = ?)", tid)
	}
	for _, mid := range f.MoodIDs {
		q = q.Where("EXISTS (SELECT 1 FROM series_moods sm WHERE sm.series_id = series.id AND sm.mood_id = ?)", mid)
	}
	if f.Format != "" {
		q = q.Where("series.format = ?", f.Format)
	}
	if f.DateFrom != nil {
		q = q.Where("series.created_at >= ?", f.DateFrom)
	}
	if f.DateTo != nil {
		q = q.Where("series.created_at <= ?", f.DateTo)
	}
	if f.IsArchived != nil {
		q = q.Where("series.is_archived = ?", *f.IsArchived)
	}
	var total int64
	q.Count(&total)
	if f.Limit <= 0 {
		f.Limit = 20
	}
	order := "series.created_at desc"
	switch f.Sort {
	case "title_asc":
		order = "series.title_vn asc"
	case "title_desc":
		order = "series.title_vn desc"
	case "created_asc":
		order = "series.created_at asc"
	}
	var items []models.Series
	err := q.Order(order).Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	if err != nil {
		return nil, 0, err
	}
	r.attachSeriesGenreIDs(ctx, items)
	return items, total, nil
}

// attachSeriesGenreIDs batch-loads genre IDs for list responses (GenreIDs is gorm:"-").
func (r *Repository) attachSeriesGenreIDs(ctx context.Context, items []models.Series) {
	if len(items) == 0 {
		return
	}
	ids := make([]string, len(items))
	byID := make(map[string]*models.Series, len(items))
	for i := range items {
		ids[i] = items[i].ID
		byID[items[i].ID] = &items[i]
		items[i].GenreIDs = nil
	}
	type row struct {
		SeriesID string `gorm:"column:series_id"`
		GenreID  string `gorm:"column:genre_id"`
	}
	var rows []row
	if err := r.db.WithContext(ctx).
		Table("series_genres").
		Select("series_id, genre_id").
		Where("series_id IN ?", ids).
		Find(&rows).Error; err != nil {
		return
	}
	for _, row := range rows {
		if s := byID[row.SeriesID]; s != nil {
			s.GenreIDs = append(s.GenreIDs, row.GenreID)
		}
	}
}

func (r *Repository) GetSeries(ctx context.Context, id string) (*models.Series, error) {
	var s models.Series
	err := r.db.WithContext(ctx).Preload("ContentProvider").First(&s, "id = ? AND is_deleted = false", id).Error
	if err != nil {
		return nil, err
	}
	r.loadSeriesTaxonomy(ctx, &s)
	return &s, nil
}

func (r *Repository) loadSeriesTaxonomy(ctx context.Context, s *models.Series) {
	r.db.WithContext(ctx).Table("series_genres").Where("series_id = ?", s.ID).Pluck("genre_id", &s.GenreIDs)
	r.db.WithContext(ctx).Table("series_tropes").Where("series_id = ?", s.ID).Pluck("trope_id", &s.TropeIDs)
	r.db.WithContext(ctx).Table("series_moods").Where("series_id = ?", s.ID).Pluck("mood_id", &s.MoodIDs)
	s.TranslatorIDs = r.loadSeriesTranslatorIDs(ctx, s.ID)
	_ = r.resolveAuthorPublisherNames(ctx, s)
}

func (r *Repository) CreateSeries(ctx context.Context, s *models.Series) error {
	if s.ID == "" {
		s.ID = uuid.New().String()
	}
	now := time.Now()
	s.CreatedAt = now
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(s).Error; err != nil {
			return err
		}
		return r.syncSeriesTaxonomy(tx, s)
	})
}

func (r *Repository) UpdateSeries(ctx context.Context, s *models.Series) error {
	now := time.Now()
	s.UpdatedAt = &now
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(s).Error; err != nil {
			return err
		}
		tx.Where("series_id = ?", s.ID).Delete(&struct{}{}, "series_genres")
		tx.Exec("DELETE FROM series_genres WHERE series_id = ?", s.ID)
		tx.Exec("DELETE FROM series_tropes WHERE series_id = ?", s.ID)
		tx.Exec("DELETE FROM series_moods WHERE series_id = ?", s.ID)
		return r.syncSeriesTaxonomy(tx, s)
	})
}

func (r *Repository) syncSeriesTaxonomy(tx *gorm.DB, s *models.Series) error {
	for _, gid := range s.GenreIDs {
		if err := tx.Exec("INSERT INTO series_genres (series_id, genre_id) VALUES (?, ?) ON CONFLICT DO NOTHING", s.ID, gid).Error; err != nil {
			return err
		}
	}
	for _, tid := range s.TropeIDs {
		if err := tx.Exec("INSERT INTO series_tropes (series_id, trope_id) VALUES (?, ?) ON CONFLICT DO NOTHING", s.ID, tid).Error; err != nil {
			return err
		}
	}
	for _, mid := range s.MoodIDs {
		if err := tx.Exec("INSERT INTO series_moods (series_id, mood_id) VALUES (?, ?) ON CONFLICT DO NOTHING", s.ID, mid).Error; err != nil {
			return err
		}
	}
	if err := tx.Exec("DELETE FROM series_translators WHERE series_id = ?", s.ID).Error; err != nil {
		return err
	}
	for _, trid := range s.TranslatorIDs {
		if trid == "" {
			continue
		}
		if err := tx.Exec("INSERT INTO series_translators (series_id, translator_id) VALUES (?, ?) ON CONFLICT DO NOTHING", s.ID, trid).Error; err != nil {
			return err
		}
	}
	return nil
}

func (r *Repository) SoftDeleteSeries(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Model(&models.Series{}).Where("id = ?", id).Update("is_deleted", true).Error
}

func (r *Repository) ListChaptersBySeries(ctx context.Context, seriesID string, limit, offset int) ([]models.Chapter, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.Chapter{}).Where("series_id = ? AND is_deleted = false", seriesID)
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if limit <= 0 {
		limit = 20
	}
	var items []models.Chapter
	err := q.Order("chapter_number asc").Limit(limit).Offset(offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) CountChaptersBySeries(ctx context.Context, seriesID string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&models.Chapter{}).
		Where("series_id = ? AND is_deleted = false", seriesID).
		Count(&count).Error
	return count, err
}

func (r *Repository) ListChapterIDsBySeries(ctx context.Context, seriesID string) ([]string, error) {
	var ids []string
	err := r.db.WithContext(ctx).Model(&models.Chapter{}).
		Where("series_id = ? AND is_deleted = false", seriesID).
		Order("chapter_number asc").
		Pluck("id", &ids).Error
	return ids, err
}

func (r *Repository) GetChapter(ctx context.Context, id string) (*models.Chapter, error) {
	var ch models.Chapter
	err := r.db.WithContext(ctx).Preload("Pages", func(db *gorm.DB) *gorm.DB {
		return db.Order("page_number asc")
	}).First(&ch, "id = ? AND is_deleted = false", id).Error
	return &ch, err
}

func (r *Repository) CreateChapter(ctx context.Context, ch *models.Chapter) error {
	if ch.ID == "" {
		ch.ID = uuid.New().String()
	}
	now := time.Now()
	ch.CreatedAt = now
	return r.db.WithContext(ctx).Create(ch).Error
}

func (r *Repository) UpdateChapter(ctx context.Context, ch *models.Chapter) error {
	now := time.Now()
	ch.UpdatedAt = &now
	return r.db.WithContext(ctx).Save(ch).Error
}

func (r *Repository) AddChapterPage(ctx context.Context, page *models.ChapterPage) error {
	if page.ID == "" {
		page.ID = uuid.New().String()
	}
	return r.db.WithContext(ctx).Create(page).Error
}

func (r *Repository) ReorderChapterPages(ctx context.Context, chapterID string, pageIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		offset := len(pageIDs) + 1000
		for i, pid := range pageIDs {
			if err := tx.Model(&models.ChapterPage{}).Where("id = ? AND chapter_id = ?", pid, chapterID).
				Update("page_number", i+1+offset).Error; err != nil {
				return err
			}
		}
		for i, pid := range pageIDs {
			if err := tx.Model(&models.ChapterPage{}).Where("id = ? AND chapter_id = ?", pid, chapterID).
				Update("page_number", i+1).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) DeleteChapterPage(ctx context.Context, chapterID, pageID string) error {
	return r.db.WithContext(ctx).Where("id = ? AND chapter_id = ?", pageID, chapterID).Delete(&models.ChapterPage{}).Error
}

func (r *Repository) LogChapterApproval(ctx context.Context, log *models.ChapterApprovalLog) error {
	if log.ID == "" {
		log.ID = uuid.New().String()
	}
	log.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(log).Error
}

type AppUserFilter struct {
	Status string
	Search string
	Limit  int
	Offset int
}

type CmsUserFilter struct {
	Search string
	RoleID string
	Status string
	Limit  int
	Offset int
}

func (r *Repository) ListAppUsers(ctx context.Context, f AppUserFilter) ([]models.AppUser, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.AppUser{})
	if f.Status != "" {
		q = q.Where("status = ?", f.Status)
	}
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(nickname) LIKE ? OR LOWER(email) LIKE ? OR phone LIKE ?", like, like, "%"+f.Search+"%")
	}
	var total int64
	q.Count(&total)
	if f.Limit <= 0 {
		f.Limit = 20
	}
	var items []models.AppUser
	err := q.Order("created_at desc").Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) GetAppUser(ctx context.Context, id string) (*models.AppUser, error) {
	var u models.AppUser
	err := r.db.WithContext(ctx).First(&u, "id = ?", id).Error
	return &u, err
}

func (r *Repository) UpdateAppUserStatus(ctx context.Context, id, status string) error {
	now := time.Now()
	return r.db.WithContext(ctx).Model(&models.AppUser{}).Where("id = ?", id).
		Updates(map[string]any{"status": status, "updated_at": now}).Error
}

func (r *Repository) CreateUserBan(ctx context.Context, ban *models.UserBan) error {
	if ban.ID == "" {
		ban.ID = uuid.New().String()
	}
	ban.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(ban).Error
}

func (r *Repository) ListCmsUsers(ctx context.Context, f CmsUserFilter) ([]models.CmsUser, int64, error) {
	q := r.db.WithContext(ctx).Model(&models.CmsUser{})
	if f.Search != "" {
		like := "%" + strings.ToLower(f.Search) + "%"
		q = q.Where("LOWER(name) LIKE ? OR LOWER(email) LIKE ?", like, like)
	}
	if f.RoleID != "" {
		q = q.Where("role_id = ?", f.RoleID)
	}
	if f.Status != "" {
		q = q.Where("status = ?", f.Status)
	}
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if f.Limit <= 0 {
		f.Limit = 20
	}
	var items []models.CmsUser
	err := q.Preload("Role").Order("created_at desc").Limit(f.Limit).Offset(f.Offset).Find(&items).Error
	return items, total, err
}

func (r *Repository) CreateCmsUser(ctx context.Context, user *models.CmsUser) error {
	if user.ID == "" {
		user.ID = uuid.New().String()
	}
	user.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(user).Error
}

func (r *Repository) ListRoles(ctx context.Context) ([]models.Role, error) {
	var items []models.Role
	err := r.db.WithContext(ctx).Order("name asc").Find(&items).Error
	return items, err
}

func (r *Repository) ListPermissions(ctx context.Context) ([]models.Permission, error) {
	var items []models.Permission
	err := r.db.WithContext(ctx).Order("module, code").Find(&items).Error
	return items, err
}

func (r *Repository) ListGenres(ctx context.Context) ([]models.Genre, error) {
	return r.ListGenresVisible(ctx, false)
}

func (r *Repository) ListGenresVisible(ctx context.Context, visibleOnly bool) ([]models.Genre, error) {
	var items []models.Genre
	q := r.db.WithContext(ctx).Order("name asc")
	if visibleOnly {
		q = q.Where("is_visible = true")
	}
	err := q.Find(&items).Error
	return items, err
}

func (r *Repository) ListTropes(ctx context.Context) ([]models.Trope, error) {
	return r.ListTropesVisible(ctx, false)
}

func (r *Repository) ListTropesVisible(ctx context.Context, visibleOnly bool) ([]models.Trope, error) {
	var items []models.Trope
	q := r.db.WithContext(ctx).Order("name asc")
	if visibleOnly {
		q = q.Where("is_visible = true")
	}
	err := q.Find(&items).Error
	return items, err
}

func (r *Repository) ListMoods(ctx context.Context) ([]models.Mood, error) {
	return r.ListMoodsVisible(ctx, false)
}

func (r *Repository) ListMoodsVisible(ctx context.Context, visibleOnly bool) ([]models.Mood, error) {
	var items []models.Mood
	q := r.db.WithContext(ctx).Order("name asc")
	if visibleOnly {
		q = q.Where("is_visible = true")
	}
	err := q.Find(&items).Error
	return items, err
}

type DashboardStats struct {
	SeriesCount     int64 `json:"seriesCount"`
	ChapterCount    int64 `json:"chapterCount"`
	PublishedCount  int64 `json:"publishedCount"`
	PendingCount    int64 `json:"pendingCount"`
	CPCount         int64 `json:"cpCount"`
	AppUserCount    int64 `json:"appUserCount"`
}

func (r *Repository) GetDashboardStats(ctx context.Context, cpFilter []string) (*DashboardStats, error) {
	var stats DashboardStats
	sq := r.db.WithContext(ctx).Model(&models.Series{}).Where("is_deleted = false")
	if len(cpFilter) > 0 {
		sq = sq.Where("content_provider_id IN ?", cpFilter)
	}
	sq.Count(&stats.SeriesCount)

	cq := r.db.WithContext(ctx).Model(&models.Chapter{}).Where("chapters.is_deleted = false")
	if len(cpFilter) > 0 {
		cq = cq.Joins("JOIN series ON series.id = chapters.series_id").
			Where("series.content_provider_id IN ?", cpFilter)
	}
	cq.Count(&stats.ChapterCount)

	pubQ := r.db.WithContext(ctx).Model(&models.Chapter{}).Where("chapters.is_deleted = false AND chapters.status = ?", "published")
	if len(cpFilter) > 0 {
		pubQ = pubQ.Joins("JOIN series ON series.id = chapters.series_id").
			Where("series.content_provider_id IN ?", cpFilter)
	}
	pubQ.Count(&stats.PublishedCount)

	pendQ := r.db.WithContext(ctx).Model(&models.Chapter{}).Where("chapters.is_deleted = false AND chapters.status = ?", "pending_review")
	if len(cpFilter) > 0 {
		pendQ = pendQ.Joins("JOIN series ON series.id = chapters.series_id").
			Where("series.content_provider_id IN ?", cpFilter)
	}
	pendQ.Count(&stats.PendingCount)

	r.db.WithContext(ctx).Model(&models.ContentProvider{}).Where("status = 'active'").Count(&stats.CPCount)
	r.db.WithContext(ctx).Model(&models.AppUser{}).Count(&stats.AppUserCount)
	return &stats, nil
}

func (r *Repository) ListPendingChapters(ctx context.Context, cpFilter []string, limit int) ([]models.Chapter, error) {
	if limit <= 0 {
		limit = 10
	}
	q := r.db.WithContext(ctx).Where("status = 'pending_review' AND is_deleted = false")
	if len(cpFilter) > 0 {
		q = q.Joins("JOIN series ON series.id = chapters.series_id").
			Where("series.content_provider_id IN ?", cpFilter)
	}
	var items []models.Chapter
	err := q.Order("created_at desc").Limit(limit).Find(&items).Error
	return items, err
}

func (r *Repository) SetCmsUserCPAssignments(ctx context.Context, cmsUserID string, cpIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("DELETE FROM cms_user_cp WHERE cms_user_id = ?", cmsUserID).Error; err != nil {
			return err
		}
		for _, cpID := range cpIDs {
			if err := tx.Exec("INSERT INTO cms_user_cp (cms_user_id, content_provider_id) VALUES (?, ?)", cmsUserID, cpID).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) SetRolePermissions(ctx context.Context, roleID string, permissionIDs []string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("DELETE FROM role_permissions WHERE role_id = ?", roleID).Error; err != nil {
			return err
		}
		for _, pid := range permissionIDs {
			if err := tx.Exec("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)", roleID, pid).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func CPFilterFromClaims(roleName string, cpIDs []string) []string {
	if roleName == "Super Admin" || roleName == "Admin" {
		return nil
	}
	return cpIDs
}
