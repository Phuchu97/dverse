package app

import (
	"context"
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

type progressRequest struct {
	SeriesID   string  `json:"seriesId" binding:"required"`
	ChapterID  string  `json:"chapterId" binding:"required"`
	PageNumber int     `json:"pageNumber"`
	Percent    float64 `json:"percent"`
}

// seriesProgressPayload is the ONLY place series-scoped completion numbers are
// exposed. Keeping them nested under "seriesProgress" makes them impossible to
// confuse with reading_progress.percent, which is a position inside one chapter.
func seriesProgressPayload(read, total int64) gin.H {
	return gin.H{
		"readChapters":  read,
		"totalChapters": total,
		"percent":       service.SeriesCompletionPercent(read, total),
		"isCaughtUp":    service.IsSeriesCaughtUp(read, total),
	}
}

// seriesProgressFor loads the completion numbers for a single series.
func (h *Handler) seriesProgressFor(ctx context.Context, userID, seriesID string) (read, total int64) {
	readCounts, _ := h.repo.BatchCountReadChapters(ctx, userID, []string{seriesID})
	totalCounts, _ := h.repo.BatchCountPublishedChapters(ctx, []string{seriesID})
	return readCounts[seriesID], totalCounts[seriesID]
}

func (h *Handler) UpsertProgress(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req progressRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	ch, err := h.repo.GetPublishedChapter(ctx, req.ChapterID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	// Trust the chapter's own series, never the client-supplied seriesId.
	seriesID := ch.SeriesID

	p := &models.ReadingProgress{
		UserID:     userID,
		SeriesID:   seriesID,
		ChapterID:  req.ChapterID,
		PageNumber: req.PageNumber,
		Percent:    req.Percent,
	}
	if err := h.repo.UpsertReadingProgress(ctx, p); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	justRead := h.maybeMarkChapterRead(ctx, userID, seriesID, ch, req)
	read, total := h.seriesProgressFor(ctx, userID, seriesID)

	c.JSON(http.StatusOK, gin.H{
		"id":         p.ID,
		"seriesId":   p.SeriesID,
		"chapterId":  p.ChapterID,
		"pageNumber": p.PageNumber,
		// Unchanged meaning: position inside THIS chapter, 0..100.
		"percent":         p.Percent,
		"updatedAt":       p.UpdatedAt,
		"chapterJustRead": justRead,
		"seriesProgress":  seriesProgressPayload(read, total),
	})
}

// maybeMarkChapterRead marks the chapter read when the reported position passes
// the threshold for this series type. Returns true only when this call flipped
// it, so the client knows to refresh its cached percentages.
//
// Paid chapters are excluded: ReadChapter 403s on them and the reader falls back
// to a preview, so scrolling a paywalled teaser must not count as reading.
func (h *Handler) maybeMarkChapterRead(
	ctx context.Context, userID, seriesID string, ch *models.Chapter, req progressRequest,
) bool {
	if ch.UnlockType != "free" {
		return false
	}

	seriesType := ""
	if s, err := h.repo.GetSeries(ctx, seriesID); err == nil {
		seriesType = s.Type
	}

	// Older manga bundles report only a page number, so derive position from the
	// page count. Skipped entirely when the client already sent a percent.
	pageCount := 0
	if req.Percent <= 0 && req.PageNumber > 0 {
		if n, err := h.repo.CountChapterPages(ctx, ch.ID); err == nil {
			pageCount = int(n)
		}
	}

	if !service.ReachedChapterReadThreshold(seriesType, req.Percent, req.PageNumber, pageCount) {
		return false
	}

	justRead, err := h.repo.MarkChapterRead(ctx, userID, seriesID, ch.ID)
	if err != nil {
		return false
	}
	return justRead
}

func (h *Handler) ListReading(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	limit, offset := parsePagination(c)
	items, total, err := h.libraryReadingItems(c.Request.Context(), userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusOK, libraryPaginated(items, total, limit, offset))
}

func (h *Handler) DeleteProgress(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	seriesID := c.Param("seriesId")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}
	// Removes the series from the library lists. Read marks in reading_history
	// are deliberately kept — they are permanent, so the chapter ticks on the
	// series page survive a "remove from library".
	if err := h.repo.DeleteReadingProgress(c.Request.Context(), userID, seriesID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}
