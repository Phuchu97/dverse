package cms

import (
	"net/http"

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
