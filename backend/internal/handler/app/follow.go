package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/gin-gonic/gin"
)

type followRequest struct {
	SeriesID string `json:"seriesId" binding:"required"`
}

func (h *Handler) FollowSeries(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req followRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	if _, err := h.repo.GetPublishedSeriesByID(ctx, req.SeriesID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	if err := h.repo.FollowSeries(ctx, userID, req.SeriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "followed"})
}

func (h *Handler) UnfollowSeries(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	seriesID := c.Param("seriesId")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	if err := h.repo.UnfollowSeries(c.Request.Context(), userID, seriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "unfollowed"})
}

func (h *Handler) ListFollowing(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	ctx := c.Request.Context()
	limit, offset := parsePagination(c)
	follows, total, err := h.repo.ListFollowedSeries(ctx, userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	series := seriesFromFollows(follows)
	c.JSON(http.StatusOK, gin.H{
		"items":  enrichSeriesList(ctx, h.repo, series),
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

func seriesFromFollows(follows []models.SeriesFollow) []models.Series {
	series := make([]models.Series, 0, len(follows))
	for _, follow := range follows {
		if follow.Series == nil || follow.Series.IsDeleted || follow.Series.IsArchived {
			continue
		}
		series = append(series, *follow.Series)
	}
	return series
}
