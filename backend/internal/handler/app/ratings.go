package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/gin-gonic/gin"
)

type ratingRequest struct {
	Rating int `json:"rating" binding:"required,min=1,max=5"`
}

func (h *Handler) GetRating(c *gin.Context) {
	seriesID := c.Param("seriesId")
	avg, count, err := h.repo.GetSeriesAverageRating(c.Request.Context(), seriesID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	resp := gin.H{
		"averageRating": avg,
		"ratingCount":   count,
	}

	userID := middleware.GetAppUserID(c)
	if userID != "" {
		if sr, err := h.repo.GetSeriesRating(c.Request.Context(), userID, seriesID); err == nil {
			resp["userRating"] = sr.Rating
		}
	}

	c.JSON(http.StatusOK, resp)
}

func (h *Handler) UpsertRating(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	seriesID := c.Param("seriesId")
	var req ratingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	if _, err := h.repo.GetSeries(ctx, seriesID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	if err := h.repo.UpsertSeriesRating(ctx, userID, seriesID, req.Rating); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"rating": req.Rating})
}
