package app

import (
	"context"
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/gin-gonic/gin"
)

const (
	libraryTabReading   = "reading"
	libraryTabFollowing = "following"
	libraryTabFavorites = "favorites"
	libraryTabCompleted = "completed"
)

func parseLibraryTab(raw string) (string, bool) {
	switch raw {
	case libraryTabReading, libraryTabFollowing, libraryTabFavorites, libraryTabCompleted:
		return raw, true
	default:
		return "", false
	}
}

func libraryPaginated(items any, total int64, limit, offset int) gin.H {
	return gin.H{
		"items":  items,
		"total":  total,
		"limit":  limit,
		"offset": offset,
	}
}

// readingProgressCards turns progress rows into cards carrying series-scoped
// completion numbers. Kept as gin.H rather than fields on models.ReadingProgress:
// the project has no AutoMigrate, so a model field without a matching column
// would break every SELECT on that table.
func (h *Handler) readingProgressCards(
	ctx context.Context, userID string, items []models.ReadingProgress,
) []gin.H {
	out := make([]gin.H, 0, len(items))
	if len(items) == 0 {
		return out
	}

	seriesIDs := make([]string, 0, len(items))
	for _, p := range items {
		seriesIDs = append(seriesIDs, p.SeriesID)
	}
	readCounts, _ := h.repo.BatchCountReadChapters(ctx, userID, seriesIDs)
	totalCounts, _ := h.repo.BatchCountPublishedChapters(ctx, seriesIDs)

	for i := range items {
		p := items[i]
		card := gin.H{
			"id":         p.ID,
			"seriesId":   p.SeriesID,
			"chapterId":  p.ChapterID,
			"pageNumber": p.PageNumber,
			// Position inside the current chapter — NOT series completion.
			"percent":        p.Percent,
			"updatedAt":      p.UpdatedAt,
			"seriesProgress": seriesProgressPayload(readCounts[p.SeriesID], totalCounts[p.SeriesID]),
		}
		if p.Series != nil {
			card["series"] = seriesCardFromModel(*p.Series)
		}
		if p.Chapter != nil {
			card["chapter"] = gin.H{
				"id":            p.Chapter.ID,
				"chapterNumber": p.Chapter.ChapterNumber,
				"titleVn":       p.Chapter.TitleVN,
				"format":        p.Chapter.Format,
				"unlockType":    p.Chapter.UnlockType,
			}
		}
		out = append(out, card)
	}
	return out
}

func (h *Handler) libraryReadingItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	items, total, err := h.repo.ListReadingProgressByCompletion(ctx, userID, false, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	return h.readingProgressCards(ctx, userID, items), total, nil
}

func (h *Handler) libraryFollowingItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	follows, total, err := h.repo.ListFollowedSeries(ctx, userID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	series := seriesFromFollows(follows)
	return enrichSeriesList(ctx, h.repo, series), total, nil
}

func (h *Handler) libraryFavoritesItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	favorites, total, err := h.repo.ListFavorites(ctx, userID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	series := seriesFromFavorites(favorites)
	return enrichSeriesList(ctx, h.repo, series), total, nil
}

// libraryCompletedItems — "đã đọc hết": every published chapter is marked read.
// Distinct from series.status == "completed" (the series finished publishing).
// Non-sticky by design: a caught-up ongoing series moves back to "Đang đọc" when
// a new chapter ships.
func (h *Handler) libraryCompletedItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	progress, total, err := h.repo.ListReadingProgressByCompletion(ctx, userID, true, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	return h.readingProgressCards(ctx, userID, progress), total, nil
}

func (h *Handler) fetchLibraryTab(ctx context.Context, userID, tab string, limit, offset int) (any, int64, error) {
	switch tab {
	case libraryTabReading:
		return h.libraryReadingItems(ctx, userID, limit, offset)
	case libraryTabFollowing:
		return h.libraryFollowingItems(ctx, userID, limit, offset)
	case libraryTabFavorites:
		return h.libraryFavoritesItems(ctx, userID, limit, offset)
	case libraryTabCompleted:
		return h.libraryCompletedItems(ctx, userID, limit, offset)
	default:
		return nil, 0, errInvalidLibraryTab
	}
}

var errInvalidLibraryTab = &libraryTabError{}

type libraryTabError struct{}

func (e *libraryTabError) Error() string {
	return "invalid library tab"
}

// ListLibrary — GET /library?tab=reading|following|favorites|completed&page=&limit=
func (h *Handler) ListLibrary(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	tab, ok := parseLibraryTab(c.Query("tab"))
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{
			"message": "tab is required; use reading, following, favorites, or completed",
		})
		return
	}

	limit, offset := parsePagination(c)
	items, total, err := h.fetchLibraryTab(c.Request.Context(), userID, tab, limit, offset)
	if err != nil {
		if err == errInvalidLibraryTab {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	resp := libraryPaginated(items, total, limit, offset)
	resp["tab"] = tab
	c.JSON(http.StatusOK, resp)
}
