package cms

import (
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/dverse/backend/internal/storage"
	"github.com/gin-gonic/gin"
)

type ChapterHandler struct {
	repo      *repository.Repository
	storage   *storage.MinioStorage
	uploadSvc *service.ChapterUploadService
	notifSvc  *service.NotificationService
}

func NewChapterHandler(repo *repository.Repository, s *storage.MinioStorage, notifSvc *service.NotificationService) *ChapterHandler {
	return &ChapterHandler{
		repo: repo, storage: s,
		uploadSvc: service.NewChapterUploadService(s),
		notifSvc:  notifSvc,
	}
}

func (h *ChapterHandler) ListBySeries(c *gin.Context) {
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
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "20"))
	if perPage <= 0 {
		perPage = 20
	}
	if perPage > 100 {
		perPage = 100
	}
	offset := 0
	if page > 1 {
		offset = (page - 1) * perPage
	}
	items, total, err := h.repo.ListChaptersBySeries(c.Request.Context(), seriesID, perPage, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

type chapterRequest struct {
	TitleVN       string  `json:"titleVn"`
	TitleEN       string  `json:"titleEn"`
	ChapterNumber int     `json:"chapterNumber" binding:"required"`
	VolumeNumber  *int    `json:"volumeNumber"`
	Format        string  `json:"format"`
	UnlockType    string  `json:"unlockType"`
	CoinPrice     int     `json:"coinPrice"`
	WffDays       *int    `json:"wffDays"`
	PreviewPages  *int    `json:"previewPagesCount"`
	PreviewPercent *float64 `json:"previewPercent"`
	ThumbnailURL  string  `json:"thumbnailUrl"`
}

func (h *ChapterHandler) Create(c *gin.Context) {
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
	var req chapterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if service.IsOneshotSeries(s) {
		count, err := h.repo.CountChaptersBySeries(c.Request.Context(), seriesID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		if count >= 1 {
			c.JSON(http.StatusBadRequest, gin.H{"message": "oneshot series can only have one chapter"})
			return
		}
	}
	format := req.Format
	if format == "" {
		format = s.Format
	}
	if format == "" {
		format = "manga"
	}
	format = service.NormalizeContentFormat(format)
	if err := service.ValidateContentFormat(format); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	unlock := req.UnlockType
	if unlock == "" {
		unlock = "free"
	}
	cmsUserID := claims.CmsUserID
	ch := &models.Chapter{
		SeriesID:          seriesID,
		TitleVN:           req.TitleVN,
		TitleEN:           req.TitleEN,
		ChapterNumber:     req.ChapterNumber,
		VolumeNumber:      req.VolumeNumber,
		Format:            format,
		Status:            "draft",
		UnlockType:        unlock,
		CoinPrice:         req.CoinPrice,
		WffDays:           req.WffDays,
		PreviewPagesCount: req.PreviewPages,
		PreviewPercent:    req.PreviewPercent,
		ThumbnailURL:      req.ThumbnailURL,
		CreatedBy:         &cmsUserID,
	}
	if err := h.repo.CreateChapter(c.Request.Context(), ch); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, ch)
}

func (h *ChapterHandler) Get(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) Update(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var req chapterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.TitleVN != "" {
		ch.TitleVN = req.TitleVN
	}
	if req.ChapterNumber > 0 {
		ch.ChapterNumber = req.ChapterNumber
	}
	if req.UnlockType != "" {
		ch.UnlockType = req.UnlockType
	}
	if err := h.repo.UpdateChapter(c.Request.Context(), ch); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) UploadPages(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	h.uploadWithService(c, ch, h.uploadSvc)
}

type reorderRequest struct {
	PageIDs []string `json:"pageIds" binding:"required"`
}

func (h *ChapterHandler) ReorderPages(c *gin.Context) {
	chID := c.Param("id")
	ch, err := h.repo.GetChapter(c.Request.Context(), chID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var req reorderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.ReorderChapterPages(c.Request.Context(), chID, req.PageIDs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "reordered"})
}

func (h *ChapterHandler) Submit(c *gin.Context)   { h.doTransition(c, "pending_review", "submit") }
func (h *ChapterHandler) Approve(c *gin.Context)  { h.doTransition(c, "approved", "approve") }

type rejectRequest struct {
	Reason string `json:"reason"`
}

func (h *ChapterHandler) Reject(c *gin.Context) {
	var req rejectRequest
	_ = c.ShouldBindJSON(&req)
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	if err := service.ValidateTransition(ch.Status, "draft"); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	ch.Status = "draft"
	_ = h.repo.UpdateChapter(c.Request.Context(), ch)
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.LogChapterApproval(c.Request.Context(), &models.ChapterApprovalLog{
		ChapterID: ch.ID, Action: "reject", ActorID: &actorID, Reason: req.Reason,
	})
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) Publish(c *gin.Context) {
	h.doTransition(c, "published", "publish")
}

type scheduleRequest struct {
	ScheduledAt string `json:"scheduledAt" binding:"required"`
}

func (h *ChapterHandler) Schedule(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var req scheduleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	t, err := time.Parse(time.RFC3339, req.ScheduledAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid datetime"})
		return
	}
	if err := service.ValidateTransition(ch.Status, "scheduled"); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	ch.Status = "scheduled"
	ch.ScheduledAt = &t
	_ = h.repo.UpdateChapter(c.Request.Context(), ch)
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.LogChapterApproval(c.Request.Context(), &models.ChapterApprovalLog{
		ChapterID: ch.ID, Action: "schedule", ActorID: &actorID,
	})
	c.JSON(http.StatusOK, ch)
}

func (h *ChapterHandler) Preview(c *gin.Context) {
	ch, err := h.repo.GetChapter(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if err := h.ensureChapterAccess(c, ch); err != nil {
		return
	}
	var textContent string
	if t, err := h.repo.GetChapterTextContent(c.Request.Context(), ch.ID); err == nil {
		textContent = t.Content
	}
	var file *models.ChapterFile
	if f, err := h.repo.GetChapterFile(c.Request.Context(), ch.ID); err == nil {
		file = f
	}
	result := service.BuildPreview(ch, textContent, file)
	c.JSON(http.StatusOK, result)
}

func (h *ChapterHandler) ensureChapterAccess(c *gin.Context, ch *models.Chapter) error {
	s, err := h.repo.GetSeries(c.Request.Context(), ch.SeriesID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return err
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return fmt.Errorf("forbidden")
	}
	return nil
}
