package cms

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type LayoutHandler struct {
	repo *repository.Repository
}

func NewLayoutHandler(repo *repository.Repository) *LayoutHandler {
	return &LayoutHandler{repo: repo}
}

type bannerRequest struct {
	Title     string  `json:"title" binding:"required"`
	Subtitle  string  `json:"subtitle"`
	ImageURL  string  `json:"imageUrl" binding:"required"`
	LinkType  string  `json:"linkType"`
	LinkURL   string  `json:"linkUrl"`
	SeriesID  *string `json:"seriesId"`
	Position  string  `json:"position"`
	Platform  string  `json:"platform"`
	SortOrder int     `json:"sortOrder"`
	StartsAt  *string `json:"startsAt"`
	EndsAt    *string `json:"endsAt"`
}

type infoPageRequest struct {
	Title     string                  `json:"title" binding:"required"`
	Eyebrow   string                  `json:"eyebrow"`
	Intro     string                  `json:"intro"`
	Sections  []models.InfoPageSection `json:"sections"`
	IsVisible *bool                   `json:"isVisible"`
}

type faqRequest struct {
	Question  string `json:"question" binding:"required"`
	Answer    string `json:"answer" binding:"required"`
	SortOrder int    `json:"sortOrder"`
}

type contactSettingsRequest struct {
	SupportEmail       string `json:"supportEmail"`
	Hotline            string `json:"hotline"`
	Address            string `json:"address"`
	FormEnabled        *bool  `json:"formEnabled"`
	FormIntro          string `json:"formIntro"`
	FormSuccessMessage string `json:"formSuccessMessage"`
}

func parseOptionalTime(value *string) (*time.Time, error) {
	if value == nil || strings.TrimSpace(*value) == "" {
		return nil, nil
	}
	t, err := time.Parse(time.RFC3339, strings.TrimSpace(*value))
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (h *LayoutHandler) ListBanners(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "50"))
	items, total, err := h.repo.ListBanners(c.Request.Context(), repository.LayoutListFilter{
		Search: c.Query("search"),
		Limit:  perPage,
		Offset: (page - 1) * perPage,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *LayoutHandler) CreateBanner(c *gin.Context) {
	var req bannerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	startsAt, err := parseOptionalTime(req.StartsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid startsAt"})
		return
	}
	endsAt, err := parseOptionalTime(req.EndsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid endsAt"})
		return
	}
	linkType := req.LinkType
	if linkType == "" {
		linkType = "external"
	}
	position := req.Position
	if position == "" {
		position = "home_hero"
	}
	platform := req.Platform
	if platform == "" {
		platform = "web"
	}
	item := &models.Banner{
		Title:     strings.TrimSpace(req.Title),
		Subtitle:  strings.TrimSpace(req.Subtitle),
		ImageURL:  strings.TrimSpace(req.ImageURL),
		LinkType:  linkType,
		LinkURL:   strings.TrimSpace(req.LinkURL),
		SeriesID:  req.SeriesID,
		Position:  position,
		Platform:  platform,
		SortOrder: req.SortOrder,
		StartsAt:  startsAt,
		EndsAt:    endsAt,
		IsVisible: true,
	}
	if err := h.repo.CreateBanner(c.Request.Context(), item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *LayoutHandler) UpdateBanner(c *gin.Context) {
	var req bannerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	startsAt, err := parseOptionalTime(req.StartsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid startsAt"})
		return
	}
	endsAt, err := parseOptionalTime(req.EndsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid endsAt"})
		return
	}
	updates := map[string]any{
		"title":      strings.TrimSpace(req.Title),
		"subtitle":   strings.TrimSpace(req.Subtitle),
		"image_url":  strings.TrimSpace(req.ImageURL),
		"link_type":  req.LinkType,
		"link_url":   strings.TrimSpace(req.LinkURL),
		"series_id":  req.SeriesID,
		"position":   req.Position,
		"platform":   req.Platform,
		"sort_order": req.SortOrder,
		"starts_at":  startsAt,
		"ends_at":    endsAt,
	}
	item, err := h.repo.UpdateBanner(c.Request.Context(), c.Param("id"), updates)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *LayoutHandler) SetBannerVisibility(c *gin.Context) {
	var req struct {
		IsVisible bool `json:"isVisible"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetBannerVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) DeleteBanner(c *gin.Context) {
	if err := h.repo.DeleteBanner(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) ReorderBanners(c *gin.Context) {
	var req struct {
		BannerIDs []string `json:"bannerIds" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if len(req.BannerIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "bannerIds required"})
		return
	}
	if err := h.repo.ReorderBanners(c.Request.Context(), req.BannerIDs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) ListInfoPages(c *gin.Context) {
	items, err := h.repo.ListInfoPages(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *LayoutHandler) GetInfoPage(c *gin.Context) {
	page, err := h.repo.GetInfoPage(c.Request.Context(), c.Param("slug"), false)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, page)
}

func (h *LayoutHandler) UpdateInfoPage(c *gin.Context) {
	var req infoPageRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]any{
		"title":    strings.TrimSpace(req.Title),
		"eyebrow":  strings.TrimSpace(req.Eyebrow),
		"intro":    strings.TrimSpace(req.Intro),
		"sections": req.Sections,
	}
	if req.IsVisible != nil {
		updates["is_visible"] = *req.IsVisible
	}
	page, err := h.repo.UpdateInfoPage(c.Request.Context(), c.Param("slug"), updates)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, page)
}

func (h *LayoutHandler) ListFaq(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "50"))
	items, total, err := h.repo.ListFaqItems(c.Request.Context(), repository.LayoutListFilter{
		Search: c.Query("search"),
		Limit:  perPage,
		Offset: (page - 1) * perPage,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *LayoutHandler) CreateFaq(c *gin.Context) {
	var req faqRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item := &models.FaqItem{
		Question:  strings.TrimSpace(req.Question),
		Answer:    strings.TrimSpace(req.Answer),
		IsVisible: true,
	}
	if req.SortOrder > 0 {
		item.SortOrder = req.SortOrder
	} else {
		next, err := h.repo.NextFaqSortOrder(c.Request.Context())
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		item.SortOrder = next
	}
	if err := h.repo.CreateFaqItem(c.Request.Context(), item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, item)
}

func (h *LayoutHandler) UpdateFaq(c *gin.Context) {
	var req faqRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	item, err := h.repo.UpdateFaqItem(c.Request.Context(), c.Param("id"), map[string]any{
		"question": strings.TrimSpace(req.Question),
		"answer":   strings.TrimSpace(req.Answer),
	})
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *LayoutHandler) SetFaqVisibility(c *gin.Context) {
	var req struct {
		IsVisible bool `json:"isVisible"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetFaqVisibility(c.Request.Context(), c.Param("id"), req.IsVisible); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) DeleteFaq(c *gin.Context) {
	if err := h.repo.DeleteFaqItem(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) ReorderFaq(c *gin.Context) {
	var req struct {
		FaqIDs []string `json:"faqIds" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if len(req.FaqIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "faqIds required"})
		return
	}
	if err := h.repo.ReorderFaqItems(c.Request.Context(), req.FaqIDs); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (h *LayoutHandler) GetContactSettings(c *gin.Context) {
	settings, err := h.repo.GetContactSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (h *LayoutHandler) UpdateContactSettings(c *gin.Context) {
	var req contactSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	updates := map[string]any{
		"support_email":        strings.TrimSpace(req.SupportEmail),
		"hotline":              strings.TrimSpace(req.Hotline),
		"address":              strings.TrimSpace(req.Address),
		"form_intro":           strings.TrimSpace(req.FormIntro),
		"form_success_message": strings.TrimSpace(req.FormSuccessMessage),
	}
	if req.FormEnabled != nil {
		updates["form_enabled"] = *req.FormEnabled
	}
	settings, err := h.repo.UpdateContactSettings(c.Request.Context(), updates)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (h *LayoutHandler) ListContactMessages(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "50"))
	items, total, err := h.repo.ListContactMessages(c.Request.Context(), perPage, (page-1)*perPage)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *LayoutHandler) PatchContactMessage(c *gin.Context) {
	var req struct {
		Status string `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.UpdateContactMessageStatus(c.Request.Context(), c.Param("id"), req.Status); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"ok": true})
}
