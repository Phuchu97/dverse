package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

type HealthHandler struct{}

func NewHealthHandler() *HealthHandler {
	return &HealthHandler{}
}

// Check godoc
// @Summary      Health check
// @Description  Returns service health status. No authentication required.
// @Tags         System
// @Produce      json
// @Success      200  {object}  apidto.HealthResponse
// @Router       /health [get]
// @Router       /api/v1/health [get]
func (h *HealthHandler) Check(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "ok",
		"service": "dverse-api",
	})
}
