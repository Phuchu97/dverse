package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/gin-gonic/gin"
)

type progressRequest struct {
	SeriesID   string  `json:"seriesId" binding:"required"`
	ChapterID  string  `json:"chapterId" binding:"required"`
	PageNumber int     `json:"pageNumber"`
	Percent    float64 `json:"percent"`
}

func (h *Handler) UpsertProgress(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req progressRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	if _, err := h.repo.GetPublishedChapter(ctx, req.ChapterID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	p := &models.ReadingProgress{
		UserID:     userID,
		SeriesID:   req.SeriesID,
		ChapterID:  req.ChapterID,
		PageNumber: req.PageNumber,
		Percent:    req.Percent,
	}
	if err := h.repo.UpsertReadingProgress(ctx, p); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, p)
}

func (h *Handler) ListReading(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	limit, offset := parsePagination(c)
	items, total, err := h.repo.ListReadingProgress(c.Request.Context(), userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"items":  items,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

func (h *Handler) DeleteProgress(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	seriesID := c.Param("seriesId")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}
	if err := h.repo.DeleteReadingProgress(c.Request.Context(), userID, seriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}
