package app

import (
	"context"
	"net/http"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

func (h *Handler) Home(c *gin.Context) {
	ctx := c.Request.Context()

	featured, _ := h.repo.ListFeaturedSeries(ctx, 20)
	recent, _ := h.repo.ListRecentPublishedSeries(ctx, 12)
	trending, _ := h.repo.ListTrendingByFavorites(ctx, 12)
	upcoming, _ := h.repo.ListUpcomingSeries(ctx, 10)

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
				"items": enrichSeriesList(ctx, h.repo, trending),
			},
			{
				"id":    "upcoming",
				"title": "Sắp ra mắt",
				"type":  "grid",
				"items": enrichSeriesList(ctx, h.repo, upcoming),
			},
		},
	})
}

func enrichSeriesList(ctx context.Context, repo *repository.Repository, series []models.Series, viewSince ...*time.Time) []gin.H {
	items := make([]gin.H, 0, len(series))
	if len(series) == 0 {
		return items
	}

	var since *time.Time
	if len(viewSince) > 0 {
		since = viewSince[0]
	}

	ids := make([]string, len(series))
	genreIDSet := make(map[string]struct{})
	for i, s := range series {
		ids[i] = s.ID
		for _, gid := range s.GenreIDs {
			genreIDSet[gid] = struct{}{}
		}
	}

	genreNames := map[string]string{}
	if len(genreIDSet) > 0 {
		genreIDs := make([]string, 0, len(genreIDSet))
		for id := range genreIDSet {
			genreIDs = append(genreIDs, id)
		}
		if genres, err := repo.GetGenresByIDs(ctx, genreIDs); err == nil {
			for _, g := range genres {
				genreNames[g.ID] = g.Name
			}
		}
	}

	var viewCounts map[string]int64
	if since != nil {
		viewCounts, _ = repo.BatchCountSeriesViewsSince(ctx, ids, since)
	} else {
		viewCounts, _ = repo.BatchCountSeriesViews(ctx, ids)
	}
	favCounts, _ := repo.BatchCountSeriesFavorites(ctx, ids)
	avgRatings, ratingCounts, _ := repo.BatchGetSeriesAverageRatings(ctx, ids)

	for _, s := range series {
		item := seriesCardFromModel(s)
		if latest, err := repo.GetLatestChapterForSeries(ctx, s.ID); err == nil {
			item["latestChapter"] = gin.H{
				"id":            latest.ID,
				"chapterNumber": latest.ChapterNumber,
				"titleVn":       latest.TitleVN,
			}
		}
		if viewCounts != nil {
			item["viewCount"] = viewCounts[s.ID]
		}
		if favCounts != nil {
			item["favoriteCount"] = favCounts[s.ID]
		}
		if avgRatings != nil && ratingCounts != nil {
			if count := ratingCounts[s.ID]; count > 0 {
				item["averageRating"] = avgRatings[s.ID]
				item["ratingCount"] = count
			}
		}
		if len(s.GenreIDs) > 0 {
			genreItems := make([]gin.H, 0, len(s.GenreIDs))
			for _, gid := range s.GenreIDs {
				name := genreNames[gid]
				if name == "" {
					continue
				}
				genreItems = append(genreItems, gin.H{"id": gid, "name": name})
			}
			if len(genreItems) > 0 {
				item["genres"] = genreItems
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
	if s.BannerURL != "" {
		item["bannerUrl"] = s.BannerURL
	}
	if s.SystemRating != nil {
		item["systemRating"] = *s.SystemRating
	}
	if s.SynopsisVN != "" {
		item["synopsisVn"] = s.SynopsisVN
	}
	if len(s.GenreIDs) > 0 {
		item["genreIds"] = s.GenreIDs
	}
	if s.UpdatedAt != nil {
		item["updatedAt"] = s.UpdatedAt
	}
	return item
}
