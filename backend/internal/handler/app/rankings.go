package app

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (h *Handler) ListRankings(c *gin.Context) {
	ctx := c.Request.Context()
	rankingType := c.DefaultQuery("type", "views")
	switch rankingType {
	case "views", "rating", "new", "favorites":
	default:
		c.JSON(http.StatusBadRequest, gin.H{"message": "type must be views, rating, new, or favorites"})
		return
	}

	period := parseRankingPeriod(c.DefaultQuery("period", "all"))

	limit := 20
	if l := c.Query("limit"); l != "" {
		if n, err := parseIntDefault(l, 20); err == nil && n > 0 {
			limit = n
		}
	}

	offset := 0
	if o := c.Query("offset"); o != "" {
		if n, err := parseIntDefault(o, 0); err == nil && n >= 0 {
			offset = n
		}
	}

	if rankingType == "favorites" {
		items, total, err := h.repo.ListTrendingByFavoritesPaginated(ctx, limit, offset)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"type":   rankingType,
			"items":  enrichSeriesList(ctx, h.repo, items),
			"total":  total,
			"limit":  limit,
			"offset": offset,
		})
		return
	}

	if rankingType == "new" {
		items, total, err := h.repo.ListNewestPublishedSeriesPaginated(ctx, limit, offset)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"type":   rankingType,
			"items":  enrichSeriesList(ctx, h.repo, items),
			"total":  total,
			"limit":  limit,
			"offset": offset,
		})
		return
	}

	if rankingType == "views" {
		items, err := h.repo.ListRankingsByViews(ctx, limit, period)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"type":   rankingType,
			"period": period,
			"items":  enrichSeriesList(ctx, h.repo, items, rankingViewSince(period)),
			"limit":  limit,
		})
		return
	}

	items, err := h.repo.ListRankings(ctx, rankingType, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"type":  rankingType,
		"items": enrichSeriesList(ctx, h.repo, items),
		"limit": limit,
	})
}
