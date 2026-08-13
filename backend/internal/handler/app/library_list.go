package app

import (
	"context"
	"net/http"

	"github.com/dverse/backend/internal/middleware"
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

func (h *Handler) libraryReadingItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	items, total, err := h.repo.ListReadingProgress(ctx, userID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	return items, total, nil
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

func (h *Handler) libraryCompletedItems(ctx context.Context, userID string, limit, offset int) (any, int64, error) {
	progress, total, err := h.repo.ListCompletedSeries(ctx, userID, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	series := seriesFromProgress(progress)
	return enrichSeriesList(ctx, h.repo, series), total, nil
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
