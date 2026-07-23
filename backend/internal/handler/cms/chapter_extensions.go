package cms

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/dverse/backend/internal/storage"
	"github.com/gin-gonic/gin"
)

type chapterListRequest struct {
	SeriesID string   `json:"seriesId"`
	CPID     string   `json:"cpId"`
	Statuses []string `json:"statuses"`
	Format   string   `json:"format"`
	Search   string   `json:"search"`
	DateFrom string   `json:"dateFrom"`
	DateTo   string   `json:"dateTo"`
	Page     int      `json:"page"`
	PerPage  int      `json:"perPage"`
}

func (h *ChapterHandler) List(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	var req chapterListRequest
	_ = c.ShouldBindJSON(&req)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	if req.CPID != "" {
		if !canAccessCP(claims, req.CPID) {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}
		cpFilter = []string{req.CPID}
	}
	offset := 0
	if req.Page > 1 && req.PerPage > 0 {
		offset = (req.Page - 1) * req.PerPage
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
	items, total, err := h.repo.ListChapters(c.Request.Context(), repository.ChapterListFilter{
		SeriesID: req.SeriesID, CPIDs: cpFilter, Statuses: req.Statuses,
		Format: req.Format, Search: req.Search, DateFrom: dateFrom, DateTo: dateTo,
		Limit: req.PerPage, Offset: offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

func (h *ChapterHandler) Patch(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var req map[string]any
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]any{}
	fieldMap := map[string]string{
		"titleVn": "title_vn", "titleEn": "title_en",
		"unlockType": "unlock_type", "coinPrice": "coin_price", "wffDays": "wff_days",
		"previewPagesCount": "preview_pages_count", "previewPercent": "preview_percent",
		"specialTag": "special_tag", "thumbnailUrl": "thumbnail_url",
		"chapterNumber": "chapter_number", "volumeNumber": "volume_number",
	}
	for jsonKey, dbCol := range fieldMap {
		if v, ok := req[jsonKey]; ok && v != nil {
			updates[dbCol] = v
		}
	}
	if err := h.repo.PatchChapter(c.Request.Context(), ch.ID, updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updated, _ := h.repo.GetChapter(c.Request.Context(), ch.ID)
	c.JSON(http.StatusOK, updated)
}

func (h *ChapterHandler) DeletePage(c *gin.Context) {
	chID := c.Param("id")
	pageID := c.Param("pageId")
	ch, err := h.repo.GetChapter(c.Request.Context(), chID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	page, err := h.repo.GetChapterPage(c.Request.Context(), chID, pageID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "page not found"})
		return
	}
	if page.ImageURL != "" {
		key := strings.TrimPrefix(page.ImageURL, "/api/v1/files/")
		_ = h.storage.DeleteObject(c.Request.Context(), key)
	}
	_ = h.repo.DeleteChapterPage(c.Request.Context(), chID, pageID)
	c.Status(http.StatusNoContent)
}

func (h *ChapterHandler) Unpublish(c *gin.Context) {
	h.doTransition(c, "hidden", "unpublish")
}

func (h *ChapterHandler) ApprovalLogs(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	logs, err := h.repo.ListChapterApprovalLogs(c.Request.Context(), ch.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}

type textContentRequest struct {
	Content string `json:"content" binding:"required"`
}

func (h *ChapterHandler) PutTextContent(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var req textContentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.UpsertChapterTextContent(c.Request.Context(), ch.ID, req.Content); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "saved"})
}

func (h *ChapterHandler) GetTextContent(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	t, err := h.repo.GetChapterTextContent(c.Request.Context(), ch.ID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, t)
}

func (h *ChapterHandler) UploadFile(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "file required"})
		return
	}
	f, err := file.Open()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	defer f.Close()
	fileType := c.PostForm("fileType")
	if fileType == "" {
		fileType = "pdf"
	}
	objectName := fmt.Sprintf("cp/chapters/%s/%s_%s", ch.ID, fileType, file.Filename)
	url, err := h.storage.Upload(c.Request.Context(), objectName, f, file.Size, file.Header.Get("Content-Type"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	sizeKb := int(file.Size / 1024)
	cf := &models.ChapterFile{ChapterID: ch.ID, FileURL: url, FileType: fileType, FileSizeKb: &sizeKb}
	_ = h.repo.UpsertChapterFile(c.Request.Context(), cf)
	c.JSON(http.StatusCreated, cf)
}

func (h *ChapterHandler) doTransition(c *gin.Context, status, action string) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	if err := h.applyChapterTransition(c, ch, status, action); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) applyChapterTransition(c *gin.Context, ch *models.Chapter, status, action string) error {
	ctx := c.Request.Context()
	if action == "submit" {
		if err := service.ValidateBeforeSubmit(ctx, h.repo, ch); err != nil {
			return err
		}
	}
	if err := service.ValidateTransition(ch.Status, status); err != nil {
		return err
	}
	claims := middleware.GetCmsClaims(c)
	if action == "publish" || action == "unpublish" {
		snap, _ := service.FullSnapshot(ctx, h.repo, ch)
		versionNo, _ := service.NextVersionNo(ctx, h.repo, ch.ID)
		_ = h.repo.CreateChapterVersion(ctx, &models.ChapterVersion{
			ChapterID: ch.ID, VersionNo: versionNo, Snapshot: snap, EditedBy: &claims.CmsUserID,
		})
	}
	ch.Status = status
	if status == "published" {
		now := time.Now()
		ch.PublishedAt = &now
		_ = h.repo.SetFirstChapterPublishedAt(ctx, ch.SeriesID, now)
	}
	if err := h.repo.UpdateChapter(ctx, ch); err != nil {
		return err
	}
	actorID := claims.CmsUserID
	_ = h.repo.LogChapterApproval(ctx, &models.ChapterApprovalLog{
		ChapterID: ch.ID, Action: action, ActorID: &actorID,
	})
	if status == "published" && h.notifSvc != nil {
		h.notifyNewChapter(ch)
	}
	return nil
}

// notifyNewChapter fires the new-chapter notification rule in the background.
func (h *ChapterHandler) notifyNewChapter(ch *models.Chapter) {
	chapterID := ch.ID
	seriesID := ch.SeriesID
	chapterNumber := ch.ChapterNumber
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
		defer cancel()
		series, err := h.repo.GetSeries(ctx, seriesID)
		if err != nil {
			return
		}
		h.notifSvc.OnNewChapter(ctx, seriesID, series.TitleVN, chapterNumber, chapterID)
	}()
}

func claimsHasPermission(claims *auth.CmsClaims, code string) bool {
	if claims == nil {
		return false
	}
	for _, p := range claims.Permissions {
		if p == code {
			return true
		}
	}
	return false
}

type bulkPublishRequest struct {
	ChapterIDs []string `json:"chapterIds"`
	All        bool     `json:"all"`
}

type bulkPublishResult struct {
	Published int `json:"published"`
	Skipped   int `json:"skipped"`
	Failed    int `json:"failed"`
}

func (h *ChapterHandler) BulkPublish(c *gin.Context) {
	seriesID := c.Param("id")
	s, err := h.repo.GetSeries(c.Request.Context(), seriesID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	var req bulkPublishRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	canApprove := claimsHasPermission(claims, "chapter.approve")
	canEdit := claimsHasPermission(claims, "chapter.edit")

	var ids []string
	if req.All {
		ids, err = h.repo.ListChapterIDsBySeries(c.Request.Context(), seriesID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
	} else {
		if len(req.ChapterIDs) == 0 {
			c.JSON(http.StatusBadRequest, gin.H{"message": "chapterIds required"})
			return
		}
		ids = req.ChapterIDs
	}

	result := bulkPublishResult{}
	for _, id := range ids {
		ch, err := h.repo.GetChapter(c.Request.Context(), id)
		if err != nil || ch.SeriesID != seriesID {
			result.Failed++
			continue
		}
		skipped, err := h.publishChapterToLive(c, ch, canEdit, canApprove)
		if skipped {
			result.Skipped++
			continue
		}
		if err != nil {
			result.Failed++
			continue
		}
		result.Published++
	}
	c.JSON(http.StatusOK, result)
}

// publishChapterToLive runs draft → review → approved → published when needed.
func (h *ChapterHandler) publishChapterToLive(
	c *gin.Context,
	ch *models.Chapter,
	canEdit, canApprove bool,
) (skipped bool, err error) {
	switch ch.Status {
	case "published":
		return true, nil
	case "hidden":
		return true, nil
	}

	if ch.Status == "draft" {
		if !canEdit {
			return false, fmt.Errorf("chapter.edit required")
		}
		if err := h.applyChapterTransition(c, ch, "pending_review", "submit"); err != nil {
			return false, err
		}
	}

	if ch.Status == "pending_review" {
		if !canApprove {
			return false, fmt.Errorf("chapter.approve required")
		}
		if err := h.applyChapterTransition(c, ch, "approved", "approve"); err != nil {
			return false, err
		}
	}

	if ch.Status == "approved" || ch.Status == "scheduled" {
		if err := h.applyChapterTransition(c, ch, "published", "publish"); err != nil {
			return false, err
		}
		return false, nil
	}

	return true, nil
}

// enhance upload with ChapterUploadService
func (h *ChapterHandler) uploadWithService(c *gin.Context, ch *models.Chapter, uploadSvc *service.ChapterUploadService) {
	s, _ := h.repo.GetSeries(c.Request.Context(), ch.SeriesID)
	form, err := c.MultipartForm()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid multipart form"})
		return
	}
	files := form.File["files"]
	if len(files) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "no files"})
		return
	}
	existing := len(ch.Pages)
	var pages []models.ChapterPage
	var warnings []string
	for i, fh := range files {
		f, err := fh.Open()
		if err != nil {
			warnings = append(warnings, fh.Filename+": open failed")
			continue
		}
		result, err := uploadSvc.UploadPage(c.Request.Context(), s.ContentProviderID, ch.SeriesID, ch.ID, existing+i+1, f, fh.Size, fh.Header.Get("Content-Type"), fh.Filename)
		f.Close()
		if err != nil {
			warnings = append(warnings, fh.Filename+": "+err.Error())
			continue
		}
		w, hgt := result.Width, result.Height
		sz := result.SizeKb
		page := models.ChapterPage{
			ChapterID: ch.ID, PageNumber: existing + i + 1,
			ImageURL: result.URL, Width: &w, Height: &hgt, FileSizeKb: &sz,
		}
		_ = h.repo.AddChapterPage(c.Request.Context(), &page)
		pages = append(pages, page)
	}
	c.JSON(http.StatusCreated, gin.H{"pages": pages, "warnings": warnings})
}

// SetUploadService is a no-op; upload service is initialized in NewChapterHandler.
func (h *ChapterHandler) SetUploadService(_ *storage.MinioStorage) {}

func (h *ChapterHandler) Delete(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	s, err := h.repo.GetSeries(c.Request.Context(), ch.SeriesID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}
	if service.IsOneshotSeries(s) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "cannot delete the only chapter of an oneshot; delete the series instead"})
		return
	}
	if err := h.repo.SoftDeleteChapter(c.Request.Context(), ch.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "chapter", ch.ID, "delete", &actorID, nil)
	c.Status(http.StatusNoContent)
}

type chapterReorderRequest struct {
	ChapterIDs []string `json:"chapterIds" binding:"required"`
}

func (h *ChapterHandler) ReorderChapters(c *gin.Context) {
	seriesID := c.Param("id")
	s, err := h.repo.GetSeries(c.Request.Context(), seriesID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	if service.IsOneshotSeries(s) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "oneshot series cannot reorder chapters"})
		return
	}
	var req chapterReorderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.ReorderChaptersInSeries(c.Request.Context(), seriesID, req.ChapterIDs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "reordered"})
}

func (h *ChapterHandler) Unschedule(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	if ch.Status != "scheduled" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "chapter is not scheduled"})
		return
	}
	ch.Status = "approved"
	ch.ScheduledAt = nil
	_ = h.repo.UpdateChapter(c.Request.Context(), ch)
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.LogChapterApproval(c.Request.Context(), &models.ChapterApprovalLog{
		ChapterID: ch.ID, Action: "unschedule", ActorID: &actorID,
	})
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) Versions(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	items, err := h.repo.ListChapterVersions(c.Request.Context(), ch.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *ChapterHandler) AuditLogs(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	logs, err := h.repo.ListAuditLogs(c.Request.Context(), "chapter", ch.ID, 100)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}
