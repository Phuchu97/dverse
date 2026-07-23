package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/gin-gonic/gin"
)

// ---- Device tokens (FCM) ----

type deviceTokenRequest struct {
	Token    string `json:"token" binding:"required"`
	Platform string `json:"platform"`
}

func (h *Handler) RegisterDeviceToken(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	var req deviceTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	platform := req.Platform
	if platform == "" {
		platform = "web"
	}
	if err := h.repo.UpsertDeviceToken(c.Request.Context(), userID, req.Token, platform); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "registered"})
}

func (h *Handler) UnregisterDeviceToken(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	var req deviceTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.DeleteDeviceToken(c.Request.Context(), userID, req.Token); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

// ---- In-app notifications ----

func (h *Handler) ListNotifications(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	limit, offset := parsePagination(c)
	items, total, unread, err := h.repo.ListNotifications(c.Request.Context(), userID, limit, offset)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "unreadCount": unread})
}

type markReadRequest struct {
	IDs []string `json:"ids"`
	All bool     `json:"all"`
}

func (h *Handler) MarkNotificationsRead(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	var req markReadRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if !req.All && len(req.IDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "ids or all required"})
		return
	}
	ids := req.IDs
	if req.All {
		ids = nil
	}
	if err := h.repo.MarkNotificationsRead(c.Request.Context(), userID, ids); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "read"})
}

// ---- Public app config + service links ----

func (h *Handler) GetAppConfig(c *gin.Context) {
	settings, err := h.repo.GetAppSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"siteName":           settings.SiteName,
		"defaultLocale":      settings.DefaultLocale,
		"maintenanceMode":    settings.MaintenanceMode,
		"maintenanceMessage": settings.MaintenanceMessage,
		"featureFlags":       settings.FeatureFlags,
	})
}

func (h *Handler) ListServiceLinks(c *gin.Context) {
	items, err := h.repo.ListServiceLinks(c.Request.Context(), true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}
