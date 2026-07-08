package cms

import (
	"net/http"
	"strconv"

	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type MetadataHandler struct {
	repo *repository.Repository
}

func NewMetadataHandler(repo *repository.Repository) *MetadataHandler {
	return &MetadataHandler{repo: repo}
}

type metadataListQuery struct {
	Search      string `form:"search"`
	VisibleOnly bool   `form:"visibleOnly"`
	Page        int    `form:"page"`
	PerPage     int    `form:"perPage"`
}

type metadataNameRequest struct {
	Name string `json:"name" binding:"required"`
}

type metadataVisibilityRequest struct {
	IsVisible bool `json:"isVisible"`
}

type contentFormatUpdateRequest struct {
	Name      string `json:"name" binding:"required"`
	SortOrder int    `json:"sortOrder"`
}

type ageRatingUpdateRequest struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
	MinAge      *int   `json:"minAge"`
	SortOrder   int    `json:"sortOrder"`
}

func parseMetadataListQuery(c *gin.Context) repository.MetadataListFilter {
	var q metadataListQuery
	_ = c.ShouldBindQuery(&q)
	if q.PerPage <= 0 {
		q.PerPage = 50
	}
	if q.Page <= 0 {
		q.Page = 1
	}
	return repository.MetadataListFilter{
		Search:      q.Search,
		VisibleOnly: q.VisibleOnly,
		Limit:       q.PerPage,
		Offset:      (q.Page - 1) * q.PerPage,
	}
}

func metadataListResponse(c *gin.Context, items []repository.MetadataItem, total int64, page, perPage int) {
	c.JSON(http.StatusOK, gin.H{
		"items":   items,
		"total":   total,
		"page":    page,
		"perPage": perPage,
	})
}

func (h *MetadataHandler) listNamed(c *gin.Context, listFn func(repository.MetadataListFilter) ([]repository.MetadataItem, int64, error)) {
	filter := parseMetadataListQuery(c)
	items, total, err := listFn(filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "50"))
	metadataListResponse(c, items, total, page, perPage)
}

// Genres
func (h *MetadataHandler) ListGenres(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListGenresMetadata(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateGenre(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateGenre(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateGenre(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateGenre(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetGenreVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetGenreVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteGenre(c *gin.Context) {
	if err := h.repo.DeleteGenre(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Tropes
func (h *MetadataHandler) ListTropes(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListTropesMetadata(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateTrope(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateTrope(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateTrope(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateTrope(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetTropeVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetTropeVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteTrope(c *gin.Context) {
	if err := h.repo.DeleteTrope(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Moods
func (h *MetadataHandler) ListMoods(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListMoodsMetadata(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateMood(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateMood(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateMood(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateMood(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetMoodVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetMoodVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteMood(c *gin.Context) {
	if err := h.repo.DeleteMood(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Authors
func (h *MetadataHandler) ListAuthors(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListAuthors(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateAuthor(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateAuthor(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateAuthor(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateAuthor(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetAuthorVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetAuthorVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteAuthor(c *gin.Context) {
	if err := h.repo.DeleteAuthor(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Publishers
func (h *MetadataHandler) ListPublishers(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListPublishers(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreatePublisher(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreatePublisher(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdatePublisher(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdatePublisher(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetPublisherVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetPublisherVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeletePublisher(c *gin.Context) {
	if err := h.repo.DeletePublisher(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Countries
func (h *MetadataHandler) ListCountries(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListCountries(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateCountry(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateCountry(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateCountry(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateCountry(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetCountryVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetCountryVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteCountry(c *gin.Context) {
	if err := h.repo.DeleteCountry(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Translators
func (h *MetadataHandler) ListTranslators(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListTranslators(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) CreateTranslator(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.CreateTranslator(c.Request.Context(), req.Name)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *MetadataHandler) UpdateTranslator(c *gin.Context) {
	var req metadataNameRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateTranslator(c.Request.Context(), c.Param("id"), req.Name)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetTranslatorVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetTranslatorVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteTranslator(c *gin.Context) {
	if err := h.repo.DeleteTranslator(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Content formats
func (h *MetadataHandler) ListContentFormats(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListContentFormats(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) UpdateContentFormat(c *gin.Context) {
	var req contentFormatUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateContentFormat(c.Request.Context(), c.Param("code"), req.Name, req.SortOrder)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetContentFormatVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetContentFormatVisibility(c.Request.Context(), c.Param("code"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteContentFormat(c *gin.Context) {
	if err := h.repo.DeleteContentFormat(c.Request.Context(), c.Param("code")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

// Age ratings
func (h *MetadataHandler) ListAgeRatings(c *gin.Context) {
	h.listNamed(c, func(f repository.MetadataListFilter) ([]repository.MetadataItem, int64, error) {
		return h.repo.ListAgeRatings(c.Request.Context(), f)
	})
}

func (h *MetadataHandler) UpdateAgeRating(c *gin.Context) {
	var req ageRatingUpdateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateAgeRating(c.Request.Context(), c.Param("code"), req.Name, req.Description, req.MinAge, req.SortOrder)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *MetadataHandler) SetAgeRatingVisibility(c *gin.Context) {
	var req metadataVisibilityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetAgeRatingVisibility(c.Request.Context(), c.Param("code"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *MetadataHandler) DeleteAgeRating(c *gin.Context) {
	if err := h.repo.DeleteAgeRating(c.Request.Context(), c.Param("code")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}
