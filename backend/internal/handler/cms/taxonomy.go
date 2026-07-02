package cms

import (
	"net/http"

	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type TaxonomyHandler struct {
	repo *repository.Repository
}

func NewTaxonomyHandler(repo *repository.Repository) *TaxonomyHandler {
	return &TaxonomyHandler{repo: repo}
}

type nameRequest struct {
	Name string `json:"name" binding:"required"`
}

func (h *TaxonomyHandler) ListGenres(c *gin.Context) {
	items, err := h.repo.ListGenres(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *TaxonomyHandler) CreateGenre(c *gin.Context) {
	var req nameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	g, err := h.repo.CreateGenre(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, g)
}

func (h *TaxonomyHandler) ListTropes(c *gin.Context) {
	items, err := h.repo.ListTropes(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *TaxonomyHandler) ListMoods(c *gin.Context) {
	items, err := h.repo.ListMoods(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}
