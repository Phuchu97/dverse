package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/gin-gonic/gin"
)

// ListSeriesChapters — GET /app/series/:slug/chapters?page=&limit=
//
// Lean, paginated chapter refs for the reader's chapter picker. The full
// series-detail response carries every chapter with every field, which is
// 413 KB on a 1989-chapter series; the picker only ever renders a number, a
// lock and a read tick, so it fetches one range at a time from here instead.
func (h *Handler) ListSeriesChapters(c *gin.Context) {
	ctx := c.Request.Context()

	s, err := h.repo.GetPublishedSeriesBySlug(ctx, c.Param("slug"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	limit, offset := parsePagination(c)
	items, total, err := h.repo.ListPublishedChapterRefs(ctx, s.ID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	// Read ticks — one indexed lookup, only for a signed-in reader.
	readChapters := map[string]bool{}
	if userID := middleware.GetAppUserID(c); userID != "" {
		readChapters, _ = h.repo.ListReadChapterIDs(ctx, userID, s.ID)
	}

	out := make([]gin.H, 0, len(items))
	for _, it := range items {
		entry := gin.H{
			"id":            it.ID,
			"chapterNumber": it.ChapterNumber,
			"unlockType":    it.UnlockType,
		}
		if it.TitleVN != "" {
			entry["titleVn"] = it.TitleVN
		}
		if len(readChapters) > 0 {
			entry["isRead"] = readChapters[it.ID]
		}
		out = append(out, entry)
	}

	c.JSON(http.StatusOK, gin.H{
		"items":  out,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	})
}
