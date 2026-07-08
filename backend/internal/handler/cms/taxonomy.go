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

// ListOptions returns visible taxonomy entries for series create/edit forms.
func (h *TaxonomyHandler) ListOptions(c *gin.Context) {
	ctx := c.Request.Context()
	genres, err := h.repo.ListGenresVisible(ctx, true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	tropes, err := h.repo.ListTropesVisible(ctx, true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	moods, err := h.repo.ListMoodsVisible(ctx, true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	authors, _, err := h.repo.ListAuthors(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 500})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	publishers, _, err := h.repo.ListPublishers(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 500})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	countries, _, err := h.repo.ListCountries(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 500})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	translators, _, err := h.repo.ListTranslators(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 500})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	formats, _, err := h.repo.ListContentFormats(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 50})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	ageRatings, _, err := h.repo.ListAgeRatings(ctx, repository.MetadataListFilter{VisibleOnly: true, Limit: 50})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"genres":         genres,
		"tropes":         tropes,
		"moods":          moods,
		"authors":        authors,
		"publishers":     publishers,
		"countries":      countries,
		"translators":    translators,
		"contentFormats": formats,
		"ageRatings":     ageRatings,
	})
}
