package app

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (h *Handler) ListGenres(c *gin.Context) {
	items, err := h.repo.ListGenresVisible(c.Request.Context(), true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}
