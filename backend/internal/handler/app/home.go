package app

import (
	"context"
	"net/http"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

func (h *Handler) Home(c *gin.Context) {
	ctx := c.Request.Context()

	featured, _ := h.repo.ListFeaturedSeries(ctx, 8)
	recent, _ := h.repo.ListRecentPublishedSeries(ctx, 12)

	c.JSON(http.StatusOK, gin.H{
		"blocks": []gin.H{
			{
				"id":    "featured",
				"title": "Nổi bật",
				"type":  "carousel",
				"items": enrichSeriesList(ctx, h.repo, featured),
			},
			{
				"id":    "recent",
				"title": "Mới cập nhật",
				"type":  "grid",
				"items": enrichSeriesList(ctx, h.repo, recent),
			},
			{
				"id":    "trending",
				"title": "Đang hot",
				"type":  "grid",
				"items": enrichSeriesList(ctx, h.repo, featured),
			},
		},
	})
}

func enrichSeriesList(ctx context.Context, repo *repository.Repository, series []models.Series) []gin.H {
	items := make([]gin.H, 0, len(series))
	for _, s := range series {
		item := seriesCardFromModel(s)
		if latest, err := repo.GetLatestChapterForSeries(ctx, s.ID); err == nil {
			item["latestChapter"] = gin.H{
				"id":            latest.ID,
				"chapterNumber": latest.ChapterNumber,
				"titleVn":       latest.TitleVN,
			}
		}
		items = append(items, item)
	}
	return items
}

func seriesCardFromModel(s models.Series) gin.H {
	item := gin.H{
		"id":           s.ID,
		"titleVn":      s.TitleVN,
		"titleEn":      s.TitleEN,
		"slug":         s.Slug,
		"thumbnailUrl": s.ThumbnailURL,
		"format":       s.Format,
		"type":         s.Type,
		"status":       s.Status,
		"author":       s.Author,
	}
	if s.SystemRating != nil {
		item["systemRating"] = *s.SystemRating
	}
	if len(s.GenreIDs) > 0 {
		item["genreIds"] = s.GenreIDs
	}
	return item
}
