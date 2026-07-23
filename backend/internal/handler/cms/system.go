package cms

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

// systemEntityID is the app_settings singleton UUID, reused as the audit-log
// entity id for system-level actions (entity_id column is a UUID).
const systemEntityID = "00000000-0000-0000-0000-000000000020"

type SystemHandler struct {
	repo     *repository.Repository
	cache    *cache.RedisCache
	notifSvc *service.NotificationService
}

func NewSystemHandler(repo *repository.Repository, cacheSvc *cache.RedisCache, notifSvc *service.NotificationService) *SystemHandler {
	return &SystemHandler{repo: repo, cache: cacheSvc, notifSvc: notifSvc}
}

// ---- 9.1 Campaigns ----

type campaignRequest struct {
	Title            string  `json:"title" binding:"required"`
	Body             string  `json:"body" binding:"required"`
	LinkURL          string  `json:"linkUrl"`
	AudienceType     string  `json:"audienceType" binding:"required"`
	AudienceSeriesID *string `json:"audienceSeriesId"`
	ScheduledAt      *string `json:"scheduledAt"`
	SendNow          bool    `json:"sendNow"`
}

func validAudienceType(t string) bool {
	switch t {
	case "all", "registered", "series_followers":
		return true
	}
	return false
}

func (h *SystemHandler) ListCampaigns(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "20"))
	if perPage <= 0 || perPage > 100 {
		perPage = 20
	}
	if page < 1 {
		page = 1
	}
	items, total, err := h.repo.ListCampaigns(c.Request.Context(), perPage, (page-1)*perPage)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *SystemHandler) CreateCampaign(c *gin.Context) {
	var req campaignRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if !validAudienceType(req.AudienceType) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid audienceType"})
		return
	}
	if req.AudienceType == "series_followers" && req.AudienceSeriesID == nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "audienceSeriesId required"})
		return
	}

	claims := middleware.GetCmsClaims(c)
	campaign := &models.NotificationCampaign{
		Title:            strings.TrimSpace(req.Title),
		Body:             strings.TrimSpace(req.Body),
		LinkURL:          strings.TrimSpace(req.LinkURL),
		AudienceType:     req.AudienceType,
		AudienceSeriesID: req.AudienceSeriesID,
		Status:           "draft",
		CreatedBy:        &claims.CmsUserID,
	}

	if req.ScheduledAt != nil && *req.ScheduledAt != "" {
		t, err := time.Parse(time.RFC3339, *req.ScheduledAt)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid scheduledAt"})
			return
		}
		campaign.ScheduledAt = &t
		campaign.Status = "scheduled"
	}

	if err := h.repo.CreateCampaign(c.Request.Context(), campaign); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	if req.SendNow {
		h.sendCampaignAsync(campaign.ID)
		campaign.Status = "sending"
	}
	c.JSON(http.StatusCreated, campaign)
}

func (h *SystemHandler) GetCampaign(c *gin.Context) {
	campaign, err := h.repo.GetCampaign(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, campaign)
}

func (h *SystemHandler) UpdateCampaign(c *gin.Context) {
	campaign, err := h.repo.GetCampaign(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if campaign.Status != "draft" && campaign.Status != "scheduled" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "only draft or scheduled campaigns can be edited"})
		return
	}
	var req campaignRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if !validAudienceType(req.AudienceType) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid audienceType"})
		return
	}

	updates := map[string]interface{}{
		"title":              strings.TrimSpace(req.Title),
		"body":               strings.TrimSpace(req.Body),
		"link_url":           strings.TrimSpace(req.LinkURL),
		"audience_type":      req.AudienceType,
		"audience_series_id": req.AudienceSeriesID,
	}
	if req.ScheduledAt != nil && *req.ScheduledAt != "" {
		t, err := time.Parse(time.RFC3339, *req.ScheduledAt)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid scheduledAt"})
			return
		}
		updates["scheduled_at"] = t
		updates["status"] = "scheduled"
	} else {
		updates["scheduled_at"] = nil
		updates["status"] = "draft"
	}

	if err := h.repo.UpdateCampaign(c.Request.Context(), campaign.ID, updates); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	updated, _ := h.repo.GetCampaign(c.Request.Context(), campaign.ID)
	c.JSON(http.StatusOK, updated)
}

func (h *SystemHandler) DeleteCampaign(c *gin.Context) {
	campaign, err := h.repo.GetCampaign(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if campaign.Status != "draft" && campaign.Status != "scheduled" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "only draft or scheduled campaigns can be deleted"})
		return
	}
	if err := h.repo.DeleteCampaign(c.Request.Context(), campaign.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *SystemHandler) SendCampaign(c *gin.Context) {
	campaign, err := h.repo.GetCampaign(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if campaign.Status == "sending" || campaign.Status == "sent" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "campaign already sent"})
		return
	}
	h.sendCampaignAsync(campaign.ID)
	c.JSON(http.StatusOK, gin.H{"message": "sending"})
}

func (h *SystemHandler) sendCampaignAsync(campaignID string) {
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Minute)
		defer cancel()
		_ = h.repo.UpdateCampaign(ctx, campaignID, map[string]interface{}{"status": "sending"})
		campaign, err := h.repo.GetCampaign(ctx, campaignID)
		if err != nil {
			return
		}
		_ = h.notifSvc.SendCampaign(ctx, campaign)
	}()
}

// ---- 9.1 Notification rules ----

type notificationRuleRequest struct {
	Enabled       *bool  `json:"enabled"`
	TitleTemplate string `json:"titleTemplate"`
	BodyTemplate  string `json:"bodyTemplate"`
}

func (h *SystemHandler) ListNotificationRules(c *gin.Context) {
	items, err := h.repo.ListNotificationRules(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *SystemHandler) UpdateNotificationRule(c *gin.Context) {
	var req notificationRuleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	rule, err := h.repo.GetNotificationRuleByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "notification rule not found"})
		return
	}

	updates := map[string]interface{}{}
	if req.Enabled != nil {
		updates["enabled"] = *req.Enabled
	}
	if req.TitleTemplate != "" {
		if err := service.ValidateNotificationRuleTemplate(rule.EventType, req.TitleTemplate); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		updates["title_template"] = req.TitleTemplate
	}
	if req.BodyTemplate != "" {
		if err := service.ValidateNotificationRuleTemplate(rule.EventType, req.BodyTemplate); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		updates["body_template"] = req.BodyTemplate
	}
	if len(updates) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "no fields to update"})
		return
	}
	if err := h.repo.UpdateNotificationRule(c.Request.Context(), c.Param("id"), updates); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	items, _ := h.repo.ListNotificationRules(c.Request.Context())
	c.JSON(http.StatusOK, gin.H{"items": items})
}

// ---- 9.2 Cache clear ----

type cacheClearRequest struct {
	Scope string `json:"scope" binding:"required"`
}

var cacheScopes = map[string]string{
	"all":      "*",
	"home":     "home*",
	"series":   "series*",
	"metadata": "metadata*",
	"rankings": "rankings*",
}

func (h *SystemHandler) ClearCache(c *gin.Context) {
	var req cacheClearRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	pattern, ok := cacheScopes[req.Scope]
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid scope"})
		return
	}
	// InvalidatePattern only touches the "cache:" namespace, so sessions and
	// view counters are never affected.
	if err := h.cache.InvalidatePattern(c.Request.Context(), pattern); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "system", systemEntityID, "cache_clear", &actorID, gin.H{"scope": req.Scope})
	c.JSON(http.StatusOK, gin.H{"message": "cache cleared", "scope": req.Scope})
}

// ---- 9.3 Service links ----

type serviceLinkRequest struct {
	Category  string `json:"category"`
	Platform  string `json:"platform"`
	Label     string `json:"label" binding:"required"`
	URL       string `json:"url" binding:"required"`
	Icon      string `json:"icon"`
	SortOrder int    `json:"sortOrder"`
	IsVisible *bool  `json:"isVisible"`
}

func (h *SystemHandler) ListServiceLinks(c *gin.Context) {
	items, err := h.repo.ListServiceLinks(c.Request.Context(), false)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *SystemHandler) CreateServiceLink(c *gin.Context) {
	var req serviceLinkRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	category := req.Category
	if category == "" {
		category = "social"
	}
	isVisible := true
	if req.IsVisible != nil {
		isVisible = *req.IsVisible
	}
	item := &models.ServiceLink{
		Category:  category,
		Platform:  strings.TrimSpace(req.Platform),
		Label:     strings.TrimSpace(req.Label),
		URL:       strings.TrimSpace(req.URL),
		Icon:      strings.TrimSpace(req.Icon),
		SortOrder: req.SortOrder,
		IsVisible: isVisible,
	}
	if err := h.repo.CreateServiceLink(c.Request.Context(), item); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *SystemHandler) UpdateServiceLink(c *gin.Context) {
	var req serviceLinkRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]interface{}{
		"label":      strings.TrimSpace(req.Label),
		"url":        strings.TrimSpace(req.URL),
		"icon":       strings.TrimSpace(req.Icon),
		"platform":   strings.TrimSpace(req.Platform),
		"sort_order": req.SortOrder,
	}
	if req.Category != "" {
		updates["category"] = req.Category
	}
	if req.IsVisible != nil {
		updates["is_visible"] = *req.IsVisible
	}
	if err := h.repo.UpdateServiceLink(c.Request.Context(), c.Param("id"), updates); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *SystemHandler) DeleteServiceLink(c *gin.Context) {
	if err := h.repo.DeleteServiceLink(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

type serviceLinkReorderRequest struct {
	IDs []string `json:"ids" binding:"required"`
}

func (h *SystemHandler) ReorderServiceLinks(c *gin.Context) {
	var req serviceLinkReorderRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.ReorderServiceLinks(c.Request.Context(), req.IDs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "reordered"})
}

// ---- 9.4 App settings ----

type appSettingsRequest struct {
	SiteName           string          `json:"siteName"`
	DefaultLocale      string          `json:"defaultLocale"`
	MaintenanceMode    *bool           `json:"maintenanceMode"`
	MaintenanceMessage *string         `json:"maintenanceMessage"`
	FeatureFlags       *map[string]any `json:"featureFlags"`
}

func (h *SystemHandler) GetAppSettings(c *gin.Context) {
	settings, err := h.repo.GetAppSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (h *SystemHandler) UpdateAppSettings(c *gin.Context) {
	var req appSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]interface{}{}
	if req.SiteName != "" {
		updates["site_name"] = strings.TrimSpace(req.SiteName)
	}
	if req.DefaultLocale != "" {
		updates["default_locale"] = req.DefaultLocale
	}
	if req.MaintenanceMode != nil {
		updates["maintenance_mode"] = *req.MaintenanceMode
	}
	if req.MaintenanceMessage != nil {
		updates["maintenance_message"] = *req.MaintenanceMessage
	}
	if req.FeatureFlags != nil {
		data, err := json.Marshal(*req.FeatureFlags)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid featureFlags"})
			return
		}
		updates["feature_flags"] = data
	}
	settings, err := h.repo.UpdateAppSettings(c.Request.Context(), updates)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	claims := middleware.GetCmsClaims(c)
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "system", systemEntityID, "app_settings_update", &actorID, nil)
	c.JSON(http.StatusOK, settings)
}
