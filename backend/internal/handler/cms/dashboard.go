package cms

import (
	"net/http"
	"strconv"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type DashboardHandler struct {
	repo *repository.Repository
}

func NewDashboardHandler(repo *repository.Repository) *DashboardHandler {
	return &DashboardHandler{repo: repo}
}

func (h *DashboardHandler) Stats(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	stats, err := h.repo.GetDashboardStats(c.Request.Context(), cpFilter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, stats)
}

func (h *DashboardHandler) PendingChapters(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	items, err := h.repo.ListPendingChapters(c.Request.Context(), cpFilter, 20)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	if items == nil {
		items = []models.Chapter{}
	}
	c.JSON(http.StatusOK, items)
}

func analyticsFilterFromRequest(c *gin.Context, claims *auth.CmsClaims) repository.AnalyticsFilter {
	days, _ := strconv.Atoi(c.DefaultQuery("days", "14"))
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	// analytics.view_own_cp without analytics.view always scopes to assigned CPs
	if !containsPermission(claims.Permissions, "analytics.view") &&
		containsPermission(claims.Permissions, "analytics.view_own_cp") &&
		len(cpFilter) == 0 && len(claims.CPIDs) > 0 {
		cpFilter = claims.CPIDs
	}
	return repository.AnalyticsFilter{
		CPFilter: cpFilter,
		Format:   c.Query("format"),
		GenreID:  c.Query("genreId"),
		Days:     days,
	}
}

func containsPermission(perms []string, code string) bool {
	for _, p := range perms {
		if p == code {
			return true
		}
	}
	return false
}

func (h *DashboardHandler) ViewsTrend(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := analyticsFilterFromRequest(c, claims)
	data, err := h.repo.GetAnalyticsViewsTrend(c.Request.Context(), filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func (h *DashboardHandler) OutputTrend(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := analyticsFilterFromRequest(c, claims)
	data, err := h.repo.GetAnalyticsOutputTrend(c.Request.Context(), filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func (h *DashboardHandler) DAUTrend(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	// Global user metrics require system-wide analytics.view
	if !containsPermission(claims.Permissions, "analytics.view") {
		c.JSON(http.StatusForbidden, gin.H{"message": "permission denied"})
		return
	}
	data, err := h.repo.GetAnalyticsUserSummary(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func (h *DashboardHandler) KPI(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := analyticsFilterFromRequest(c, claims)
	globalUsers := containsPermission(claims.Permissions, "analytics.view")
	data, err := h.repo.GetAnalyticsKPI(c.Request.Context(), filter, globalUsers)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func (h *DashboardHandler) CompletionRate(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := analyticsFilterFromRequest(c, claims)
	data, err := h.repo.GetAnalyticsCompletionRate(c.Request.Context(), filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}

func (h *DashboardHandler) TopSeries(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := analyticsFilterFromRequest(c, claims)
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	data, err := h.repo.GetAnalyticsTopSeries(c.Request.Context(), filter, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, data)
}
