package app

import (
	"net/http"
	"strings"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

func bannerHref(b models.Banner) string {
	if b.LinkType == "series" && b.SeriesSlug != "" {
		return "/truyen/" + b.SeriesSlug
	}
	if b.LinkURL != "" {
		return b.LinkURL
	}
	return ""
}

func (h *Handler) ListBanners(c *gin.Context) {
	position := c.DefaultQuery("position", "home_hero")
	platform := c.DefaultQuery("platform", "web")
	items, err := h.repo.ListActiveBanners(c.Request.Context(), position, platform)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	out := make([]gin.H, 0, len(items))
	for _, b := range items {
		out = append(out, gin.H{
			"id":       b.ID,
			"title":    b.Title,
			"subtitle": b.Subtitle,
			"imageUrl": b.ImageURL,
			"href":     bannerHref(b),
		})
	}
	c.JSON(http.StatusOK, gin.H{"items": out})
}

func (h *Handler) GetInfoPage(c *gin.Context) {
	page, err := h.repo.GetInfoPage(c.Request.Context(), c.Param("slug"), true)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, page)
}

func (h *Handler) ListFaq(c *gin.Context) {
	items, _, err := h.repo.ListFaqItems(c.Request.Context(), repository.LayoutListFilter{VisibleOnly: true, Limit: 200})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items})
}

func (h *Handler) GetContact(c *gin.Context) {
	settings, err := h.repo.GetContactSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	page, _ := h.repo.GetInfoPage(c.Request.Context(), "lien-he", true)
	resp := gin.H{
		"supportEmail":       settings.SupportEmail,
		"hotline":            settings.Hotline,
		"address":            settings.Address,
		"formEnabled":        settings.FormEnabled,
		"formIntro":          settings.FormIntro,
		"formSuccessMessage": settings.FormSuccessMessage,
	}
	if page != nil {
		resp["title"] = page.Title
		resp["eyebrow"] = page.Eyebrow
		resp["intro"] = page.Intro
	}
	c.JSON(http.StatusOK, resp)
}

func (h *Handler) SubmitContact(c *gin.Context) {
	settings, err := h.repo.GetContactSettings(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	if !settings.FormEnabled {
		c.JSON(http.StatusForbidden, gin.H{"message": "contact form disabled"})
		return
	}
	var req struct {
		Name    string `json:"name" binding:"required"`
		Email   string `json:"email"`
		Phone   string `json:"phone"`
		Subject string `json:"subject"`
		Message string `json:"message" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	msg := &models.ContactMessage{
		Name:    strings.TrimSpace(req.Name),
		Email:   strings.TrimSpace(req.Email),
		Phone:   strings.TrimSpace(req.Phone),
		Subject: strings.TrimSpace(req.Subject),
		Message: strings.TrimSpace(req.Message),
	}
	if err := h.repo.CreateContactMessage(c.Request.Context(), msg); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, gin.H{
		"ok":      true,
		"message": settings.FormSuccessMessage,
	})
}
