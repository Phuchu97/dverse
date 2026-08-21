package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

func (h *Handler) ListSeries(c *gin.Context) {
	ctx := c.Request.Context()
	limit, offset := parsePagination(c)

	if c.Query("status") == "upcoming" {
		items, total, err := h.repo.ListUpcomingSeriesPaginated(ctx, limit, offset)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"items":  enrichSeriesList(ctx, h.repo, items),
			"total":  total,
			"limit":  limit,
			"offset": offset,
		})
		return
	}

	f := repository.PublishedSeriesFilter{
		Search: c.Query("q"),
		GenreID: c.Query("genreId"),
		Format:  c.Query("format"),
		Sort:    c.Query("sort"),
		Limit:   limit,
		Offset:  offset,
	}

	items, total, err := h.repo.ListPublishedSeries(ctx, f)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	userID := middleware.GetAppUserID(c)
	if userID != "" && f.Search != "" {
		_ = h.repo.AddSearchHistory(ctx, userID, f.Search)
	}

	seriesItems := make([]gin.H, 0, len(items))
	for _, s := range items {
		seriesItems = append(seriesItems, seriesCardFromModel(s))
	}

	c.JSON(http.StatusOK, gin.H{
		"items":  seriesItems,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}

func (h *Handler) GetSeries(c *gin.Context) {
	ctx := c.Request.Context()
	slug := c.Param("slug")

	s, err := h.repo.GetPublishedSeriesBySlug(ctx, slug)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	chapters, err := h.repo.ListPublishedChaptersBySeries(ctx, s.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	// Per-chapter read flags — only meaningful for a signed-in reader.
	userID := middleware.GetAppUserID(c)
	readChapters, _ := h.repo.ListReadChapterIDs(ctx, userID, s.ID)
	// Counted against the published list only, so an unpublished-but-read
	// chapter can never make the numerator exceed the denominator.
	readPublishedCount := int64(0)

	chapterItems := make([]gin.H, 0, len(chapters))
	for _, ch := range chapters {
		item := gin.H{
			"id":            ch.ID,
			"chapterNumber": ch.ChapterNumber,
			"titleVn":       ch.TitleVN,
			"titleEn":       ch.TitleEN,
			"format":        ch.Format,
			"unlockType":    ch.UnlockType,
			"publishedAt":   ch.PublishedAt,
		}
		if userID != "" {
			item["isRead"] = readChapters[ch.ID]
			if readChapters[ch.ID] {
				readPublishedCount++
			}
		}
		chapterItems = append(chapterItems, item)
	}

	avgRating, ratingCount, _ := h.repo.GetSeriesAverageRating(ctx, s.ID)
	viewCounts, _ := h.repo.BatchCountSeriesViews(ctx, []string{s.ID})
	favCounts, _ := h.repo.BatchCountSeriesFavorites(ctx, []string{s.ID})
	followCounts, _ := h.repo.BatchCountSeriesFollows(ctx, []string{s.ID})

	resp := seriesCardFromModel(*s)
	resp["synopsisVn"] = s.SynopsisVN
	resp["synopsisEn"] = s.SynopsisEN
	resp["bannerUrl"] = s.BannerURL
	resp["ageRating"] = s.AgeRating
	resp["artist"] = s.Artist
	resp["titleEn"] = s.TitleEN
	resp["createdAt"] = s.CreatedAt
	if s.UpdatedAt != nil {
		resp["updatedAt"] = *s.UpdatedAt
	}
	resp["commentEnabled"] = s.CommentEnabled
	resp["chapters"] = chapterItems
	resp["averageRating"] = avgRating
	resp["ratingCount"] = ratingCount
	if viewCounts != nil {
		resp["viewCount"] = viewCounts[s.ID]
	}
	if favCounts != nil {
		resp["favoriteCount"] = favCounts[s.ID]
	}
	if followCounts != nil {
		resp["followCount"] = followCounts[s.ID]
	}
	if len(s.GenreIDs) > 0 {
		genres, err := h.repo.GetGenresByIDs(ctx, s.GenreIDs)
		if err == nil {
			genreItems := make([]gin.H, 0, len(genres))
			for _, g := range genres {
				genreItems = append(genreItems, gin.H{"id": g.ID, "name": g.Name})
			}
			resp["genres"] = genreItems
		}
	}
	if cp, err := h.repo.GetContentProvider(ctx, s.ContentProviderID); err == nil {
		resp["contentProviderName"] = cp.Name
	}

	if userID != "" {
		// seriesProgress is the only place series-scoped completion lives, kept
		// separate from readingProgress below (a position inside one chapter).
		resp["seriesProgress"] = seriesProgressPayload(readPublishedCount, int64(len(chapters)))

		if fav, err := h.repo.IsSeriesFavorited(ctx, userID, s.ID); err == nil {
			resp["isFavorited"] = fav
		}
		if followed, err := h.repo.IsSeriesFollowed(ctx, userID, s.ID); err == nil {
			resp["isFollowed"] = followed
		}
		if prog, err := h.repo.GetReadingProgressForSeries(ctx, userID, s.ID); err == nil {
			resp["readingProgress"] = gin.H{
				"chapterId":  prog.ChapterID,
				"pageNumber": prog.PageNumber,
				"percent":    prog.Percent,
			}
		}
		if sr, err := h.repo.GetSeriesRating(ctx, userID, s.ID); err == nil {
			resp["userRating"] = sr.Rating
		}
	}

	c.JSON(http.StatusOK, resp)
}
