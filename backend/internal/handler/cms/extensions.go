package cms

import (
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

func writeCSV(c *gin.Context, filename string, headers []string, rows [][]string) {
	c.Header("Content-Type", "text/csv")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=%q", filename))
	w := csv.NewWriter(c.Writer)
	_ = w.Write(headers)
	for _, row := range rows {
		_ = w.Write(row)
	}
	w.Flush()
}

func (h *ContentProviderHandler) Summary(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	id := c.Param("id")
	if !canAccessCP(claims, id) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	summary, err := h.repo.GetCPSummary(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, summary)
}

type cpStatusRequest struct {
	Status string `json:"status" binding:"required"`
}

func (h *ContentProviderHandler) PatchStatus(c *gin.Context) {
	id := c.Param("id")
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, id) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	var req cpStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.UpdateCPStatus(c.Request.Context(), id, req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "content_provider", id, "status_change", &actorID, req)
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *ContentProviderHandler) StorageStats(c *gin.Context) {
	id := c.Param("id")
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, id) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	pages, sizeKb, err := h.repo.GetCPStorageStats(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pageCount": pages, "storageKb": sizeKb})
}

func (h *ContentProviderHandler) ExportCSV(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	items, err := h.repo.ListContentProvidersForExport(c.Request.Context(), filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	var rows [][]string
	for _, cp := range items {
		rows = append(rows, []string{cp.ID, cp.Name, cp.ContactEmail, cp.Status, cp.CreatedAt.Format(time.RFC3339)})
	}
	writeCSV(c, "content-providers.csv", []string{"id", "name", "contact_email", "status", "created_at"}, rows)
}

func (h *SeriesHandler) Patch(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	var req map[string]any
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]any{}
	fieldMap := map[string]string{
		"titleVn": "title_vn", "titleEn": "title_en", "slug": "slug",
		"author": "author", "artist": "artist", "publisher": "publisher",
		"synopsisVn": "synopsis_vn", "synopsisEn": "synopsis_en",
		"thumbnailUrl": "thumbnail_url",
		"bannerUrl": "banner_url", "status": "status", "ageRating": "age_rating",
		"seoSlug": "seo_slug", "seoMetaDescription": "seo_meta_description",
		"commentEnabled": "comment_enabled", "licenseOwner": "license_owner",
		"systemRating": "system_rating", "adminRating": "admin_rating",
	}
	for jsonKey, dbCol := range fieldMap {
		if v, ok := req[jsonKey]; ok && v != nil {
			updates[dbCol] = v
		}
	}
	typeFormatChanging := false
	if v, ok := req["type"].(string); ok && v != "" {
		seriesType := service.NormalizeSeriesType(v)
		if err := service.ValidateSeriesType(seriesType); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		if seriesType != s.Type {
			typeFormatChanging = true
		}
	}
	if v, ok := req["format"].(string); ok && v != "" {
		format := service.NormalizeContentFormat(v)
		if err := service.ValidateContentFormat(format); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		if format != s.Format {
			typeFormatChanging = true
		}
	}
	var chapterCount int64
	if typeFormatChanging {
		var err error
		chapterCount, err = h.repo.CountChaptersBySeries(c.Request.Context(), s.ID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		if chapterCount > 0 {
			c.JSON(http.StatusBadRequest, gin.H{"message": "cannot change type or format after chapters exist"})
			return
		}
	}
	newSeriesType := s.Type
	if v, ok := req["type"].(string); ok && v != "" {
		seriesType := service.NormalizeSeriesType(v)
		if seriesType != s.Type {
			updates["type"] = seriesType
			newSeriesType = seriesType
		}
	}
	if v, ok := req["format"].(string); ok && v != "" {
		format := service.NormalizeContentFormat(v)
		if format != s.Format {
			updates["format"] = format
		}
	}
	if slug, ok := req["slug"].(string); ok && slug != "" {
		exists, _ := h.repo.SlugExists(c.Request.Context(), slug, s.ID)
		if exists {
			c.JSON(http.StatusBadRequest, gin.H{"message": "slug already exists"})
			return
		}
	}
	if v, ok := req["licenseStartAt"]; ok {
		if dateStr, ok := v.(string); ok && dateStr != "" {
			if t, err := time.Parse("2006-01-02", dateStr); err == nil {
				updates["license_start_at"] = t
			}
		}
	}
	if v, ok := req["licenseEndAt"]; ok {
		if dateStr, ok := v.(string); ok && dateStr != "" {
			if t, err := time.Parse("2006-01-02", dateStr); err == nil {
				updates["license_end_at"] = t
			}
		}
	}
	if err := h.repo.PatchSeries(c.Request.Context(), s.ID, updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if _, typeChanged := req["type"]; typeChanged && chapterCount == 0 &&
		service.IsOneshotSeries(&models.Series{Type: newSeriesType}) &&
		!service.IsOneshotSeries(s) {
		format := s.Format
		if v, ok := updates["format"].(string); ok {
			format = v
		}
		actorID := claims.CmsUserID
		ch := &models.Chapter{
			SeriesID:      s.ID,
			TitleVN:       s.TitleVN,
			ChapterNumber: 1,
			Format:        format,
			Status:        "draft",
			UnlockType:    "free",
			CreatedBy:     &actorID,
		}
		if err := h.repo.CreateChapter(c.Request.Context(), ch); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "series updated but oneshot chapter failed: " + err.Error()})
			return
		}
	}
	genreIDs, tropeIDs, moodIDs := s.GenreIDs, s.TropeIDs, s.MoodIDs
	taxonomyChanged := false
	if _, ok := req["genreIds"]; ok {
		taxonomyChanged = true
		genreIDs = toStringSlice(req["genreIds"])
	}
	if _, ok := req["tropeIds"]; ok {
		taxonomyChanged = true
		tropeIDs = toStringSlice(req["tropeIds"])
	}
	if _, ok := req["moodIds"]; ok {
		taxonomyChanged = true
		moodIDs = toStringSlice(req["moodIds"])
	}
	if taxonomyChanged {
		_ = h.repo.UpdateSeriesTaxonomy(c.Request.Context(), s.ID, genreIDs, tropeIDs, moodIDs)
	}
	if v, ok := req["contentWarning"]; ok {
		s.ContentWarning = toStringSlice(v)
		_ = h.repo.UpdateSeries(c.Request.Context(), s)
	}
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "patch", &actorID, req)
	updated, _ := h.repo.GetSeries(c.Request.Context(), s.ID)
	c.JSON(http.StatusOK, updated)
}

func toStringSlice(v any) []string {
	if v == nil {
		return []string{}
	}
	arr, ok := v.([]any)
	if !ok {
		if s, ok := v.(string); ok {
			return []string{s}
		}
		return []string{}
	}
	out := make([]string, 0, len(arr))
	for _, item := range arr {
		if s, ok := item.(string); ok {
			out = append(out, s)
		}
	}
	return out
}

func (h *SeriesHandler) Duplicate(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	dup, err := h.repo.DuplicateSeries(c.Request.Context(), s.ID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "duplicate", &actorID, gin.H{"newId": dup.ID})
	c.JSON(http.StatusCreated, dup)
}

func (h *SeriesHandler) Unarchive(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	_ = h.repo.UnarchiveSeries(c.Request.Context(), s.ID)
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "unarchive", &actorID, nil)
	updated, _ := h.repo.GetSeries(c.Request.Context(), s.ID)
	c.JSON(http.StatusOK, updated)
}

func (h *SeriesHandler) AuditLogs(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	logs, err := h.repo.ListAuditLogs(c.Request.Context(), "series", s.ID, 100)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}

func (h *SeriesHandler) ExportCSV(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	items, err := h.repo.ListSeriesForExport(c.Request.Context(), cpFilter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.writeSeriesCSV(c, items)
}

func (h *SeriesHandler) ExportCSVFiltered(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	var req seriesListRequest
	_ = c.ShouldBindJSON(&req)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	if req.CPID != "" {
		if !canAccessCP(claims, req.CPID) {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}
		cpFilter = []string{req.CPID}
	}
	var dateFrom, dateTo *time.Time
	if req.DateFrom != "" {
		if t, err := time.Parse(time.RFC3339, req.DateFrom); err == nil {
			dateFrom = &t
		}
	}
	if req.DateTo != "" {
		if t, err := time.Parse(time.RFC3339, req.DateTo); err == nil {
			dateTo = &t
		}
	}
	items, err := h.repo.ListSeriesForExportFiltered(c.Request.Context(), repository.SeriesFilter{
		CPIDs: cpFilter, Status: req.Status, Search: req.Search, GenreID: req.GenreID,
		GenreIDs: req.GenreIDs, TropeIDs: req.TropeIDs, MoodIDs: req.MoodIDs,
		Format: req.Format, DateFrom: dateFrom, DateTo: dateTo, IsArchived: req.IsArchived,
		Sort: req.Sort,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.writeSeriesCSV(c, items)
}

func (h *SeriesHandler) writeSeriesCSV(c *gin.Context, items []models.Series) {
	var rows [][]string
	for _, s := range items {
		licenseStart, licenseEnd, licenseOwner := "", "", s.LicenseOwner
		if s.LicenseStartAt != nil {
			licenseStart = s.LicenseStartAt.Format("2006-01-02")
		}
		if s.LicenseEndAt != nil {
			licenseEnd = s.LicenseEndAt.Format("2006-01-02")
		}
		genres := strings.Join(s.GenreIDs, ";")
		tropes := strings.Join(s.TropeIDs, ";")
		moods := strings.Join(s.MoodIDs, ";")
		rows = append(rows, []string{
			s.ID, s.TitleVN, s.TitleEN, s.Slug, s.Status, s.Author, s.Artist,
			strconv.FormatBool(s.IsArchived), genres, tropes, moods,
			licenseStart, licenseEnd, licenseOwner,
			s.CreatedAt.Format(time.RFC3339),
		})
	}
	writeCSV(c, "series.csv", []string{
		"id", "title_vn", "title_en", "slug", "status", "author", "artist",
		"archived", "genres", "tropes", "moods", "license_start", "license_end",
		"license_owner", "created_at",
	}, rows)
}

func (h *SeriesHandler) Summary(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	summary, err := h.repo.GetSeriesSummary(c.Request.Context(), s.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, summary)
}

func (h *SeriesHandler) StorageStats(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	pages, sizeKb, err := h.repo.GetSeriesStorageStats(c.Request.Context(), s.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pageCount": pages, "storageKb": sizeKb})
}

func (h *SeriesHandler) GetRelated(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	items, err := h.repo.GetSeriesRelated(c.Request.Context(), s.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

type relatedSeriesRequest struct {
	RelatedIDs []string `json:"relatedIds"`
}

func (h *SeriesHandler) PutRelated(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	var req relatedSeriesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SyncSeriesRelated(c.Request.Context(), s.ID, req.RelatedIDs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "related_update", &actorID, req)
	items, _ := h.repo.GetSeriesRelated(c.Request.Context(), s.ID)
	c.JSON(http.StatusOK, items)
}

func (h *DashboardHandler) CPStats(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	cpID := c.Param("id")
	if !canAccessCP(claims, cpID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	summary, err := h.repo.GetCPSummary(c.Request.Context(), cpID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, summary)
}
