package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/gin-gonic/gin"
)

type favoriteRequest struct {
	SeriesID string `json:"seriesId" binding:"required"`
}

func (h *Handler) ListFavorites(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	ctx := c.Request.Context()
	limit, offset := parsePagination(c)
	items, total, err := h.libraryFavoritesItems(ctx, userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, libraryPaginated(items, total, limit, offset))
}

func seriesFromFavorites(favorites []models.UserFavorite) []models.Series {
	series := make([]models.Series, 0, len(favorites))
	for _, favorite := range favorites {
		if favorite.Series == nil || favorite.Series.IsDeleted || favorite.Series.IsArchived {
			continue
		}
		series = append(series, *favorite.Series)
	}
	return series
}

func (h *Handler) AddFavorite(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req favoriteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	if _, err := h.repo.GetPublishedSeriesByID(ctx, req.SeriesID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	if err := h.repo.AddFavorite(ctx, userID, req.SeriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "added"})
}

func (h *Handler) RemoveFavorite(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	seriesID := c.Param("seriesId")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	if err := h.repo.RemoveFavorite(c.Request.Context(), userID, seriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "removed"})
}

func (h *Handler) ListCompleted(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	ctx := c.Request.Context()
	limit, offset := parsePagination(c)
	items, total, err := h.libraryCompletedItems(ctx, userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, libraryPaginated(items, total, limit, offset))
}

// seriesFromProgress is no longer used: the completed tab now returns progress
// cards (with seriesProgress) via readingProgressCards, and the deleted/archived
// filter it applied in Go moved into the SQL in
// ListReadingProgressByCompletion — where it also counts toward `total`.
