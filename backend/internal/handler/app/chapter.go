package app

import (
	"context"
	"net/http"
	"time"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

func (h *Handler) GetChapter(c *gin.Context) {
	ctx := c.Request.Context()
	id := c.Param("id")

	ch, err := h.repo.GetPublishedChapter(ctx, id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	resp := gin.H{
		"id":            ch.ID,
		"seriesId":      ch.SeriesID,
		"chapterNumber": ch.ChapterNumber,
		"titleVn":       ch.TitleVN,
		"titleEn":       ch.TitleEN,
		"format":        ch.Format,
		"unlockType":    ch.UnlockType,
		"coinPrice":     ch.CoinPrice,
		"publishedAt":   ch.PublishedAt,
		"thumbnailUrl":  ch.ThumbnailURL,
	}

	// Everything the reader chrome needs, so it no longer has to download the
	// whole series just to find neighbours and a title (413 KB on a
	// 1989-chapter series).
	if series, err := h.repo.GetSeries(ctx, ch.SeriesID); err == nil {
		resp["seriesSlug"] = series.Slug
		resp["seriesTitle"] = series.TitleVN

		seriesInfo := gin.H{
			"id":           series.ID,
			"slug":         series.Slug,
			"titleVn":      series.TitleVN,
			"thumbnailUrl": series.ThumbnailURL,
			"format":       series.Format,
		}
		ids := []string{series.ID}
		if views, err := h.repo.BatchCountSeriesViews(ctx, ids); err == nil {
			seriesInfo["viewCount"] = views[series.ID]
		}
		if favs, err := h.repo.BatchCountSeriesFavorites(ctx, ids); err == nil {
			seriesInfo["favoriteCount"] = favs[series.ID]
		}
		if follows, err := h.repo.BatchCountSeriesFollows(ctx, ids); err == nil {
			seriesInfo["followCount"] = follows[series.ID]
		}
		resp["series"] = seriesInfo
	}

	if prevID, nextID, err := h.repo.GetAdjacentPublishedChapterIDs(ctx, ch.SeriesID, ch.ChapterNumber); err == nil {
		if prevID != "" {
			resp["prevChapterId"] = prevID
		}
		if nextID != "" {
			resp["nextChapterId"] = nextID
		}
	}
	if total, err := h.repo.CountPublishedChaptersBySeries(ctx, ch.SeriesID); err == nil {
		resp["totalChapters"] = total
	}
	if pos, err := h.repo.GetPublishedChapterPosition(ctx, ch.SeriesID, ch.ChapterNumber); err == nil {
		resp["chapterIndex"] = pos
	}

	// Reader quick actions (theo dõi / yêu thích / đánh giá) need this to render
	// their state without a second series fetch.
	if userID := middleware.GetAppUserID(c); userID != "" {
		state := gin.H{}
		if followed, err := h.repo.IsSeriesFollowed(ctx, userID, ch.SeriesID); err == nil {
			state["isFollowed"] = followed
		}
		if fav, err := h.repo.IsSeriesFavorited(ctx, userID, ch.SeriesID); err == nil {
			state["isFavorited"] = fav
		}
		if sr, err := h.repo.GetSeriesRating(ctx, userID, ch.SeriesID); err == nil {
			state["userRating"] = sr.Rating
		}
		if read, err := h.repo.ListReadChapterIDs(ctx, userID, ch.SeriesID); err == nil {
			state["isRead"] = read[ch.ID]
		}
		resp["userState"] = state
	}

	c.JSON(http.StatusOK, resp)
}

func (h *Handler) ReadChapter(c *gin.Context) {
	ctx := c.Request.Context()
	id := c.Param("id")

	ch, err := h.repo.GetPublishedChapter(ctx, id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	if ch.UnlockType != "free" {
		c.JSON(http.StatusForbidden, gin.H{
			"message":    "chapter requires unlock",
			"unlockType": ch.UnlockType,
			"coinPrice":  ch.CoinPrice,
		})
		return
	}

	result, err := h.repo.GetChapterForRead(ctx, id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	resp := gin.H{
		"chapter": gin.H{
			"id":            result.Chapter.ID,
			"seriesId":      result.Chapter.SeriesID,
			"chapterNumber": result.Chapter.ChapterNumber,
			"titleVn":       result.Chapter.TitleVN,
			"format":        result.Chapter.Format,
		},
	}
	if result.TextContent != "" {
		resp["textContent"] = result.TextContent
	}
	if len(result.Pages) > 0 {
		resp["pages"] = result.Pages
	}
	if result.File != nil {
		resp["file"] = result.File
	}

	h.recordChapterView(c, ch.ID, ch.SeriesID)

	c.JSON(http.StatusOK, resp)
}

// recordChapterView counts a chapter view with 30-minute dedupe per actor.
// Counters live in Redis; the flush worker persists them to Postgres in batches.
func (h *Handler) recordChapterView(c *gin.Context, chapterID, seriesID string) {
	userID := middleware.GetAppUserID(c)
	actorID := userID
	if actorID == "" {
		actorID = "ip:" + c.ClientIP()
	}

	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()

		isNew, err := h.cache.TryMarkChapterViewed(ctx, actorID, chapterID)
		if err != nil || !isNew {
			return
		}
		_ = h.cache.IncrChapterView(ctx, chapterID)

		if userID != "" {
			_ = h.repo.UpsertReadingHistory(ctx, userID, seriesID, chapterID)
		}
	}()
}

func (h *Handler) PreviewChapter(c *gin.Context) {
	ctx := c.Request.Context()
	id := c.Param("id")

	ch, err := h.repo.GetPublishedChapter(ctx, id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	full, err := h.repo.GetChapter(ctx, id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}
	ch.Pages = full.Pages

	var textContent string
	if t, err := h.repo.GetChapterTextContent(ctx, id); err == nil {
		textContent = t.Content
	}

	var file *models.ChapterFile
	if f, err := h.repo.GetChapterFile(ctx, id); err == nil {
		file = f
	}

	result := service.BuildPreview(ch, textContent, file)
	c.JSON(http.StatusOK, result)
}
