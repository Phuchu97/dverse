package app

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (h *Handler) ListRankings(c *gin.Context) {
	rankingType := c.DefaultQuery("type", "views")
	switch rankingType {
	case "views", "rating", "new":
	default:
		c.JSON(http.StatusBadRequest, gin.H{"message": "type must be views, rating, or new"})
		return
	}

	limit := 20
	if l := c.Query("limit"); l != "" {
		if n, err := parseIntDefault(l, 20); err == nil && n > 0 {
			limit = n
		}
	}

	items, err := h.repo.ListRankings(c.Request.Context(), rankingType, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"type":  rankingType,
		"items": items,
		"limit": limit,
	})
}
