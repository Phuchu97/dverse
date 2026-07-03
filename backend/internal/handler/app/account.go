package app

import (
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type profileRequest struct {
	Nickname  string  `json:"nickname"`
	AvatarURL string  `json:"avatarUrl"`
	Bio       string  `json:"bio"`
	Gender    string  `json:"gender"`
	Country   string  `json:"country"`
	Language  string  `json:"language"`
}

type passwordRequest struct {
	CurrentPassword string `json:"currentPassword" binding:"required"`
	NewPassword     string `json:"newPassword" binding:"required,min=6"`
}

type settingsRequest struct {
	NotifyNewChapter *bool `json:"notifyNewChapter"`
	NotifyPromo      *bool `json:"notifyPromo"`
	NotifySystem     *bool `json:"notifySystem"`
	DownloadWifiOnly *bool `json:"downloadWifiOnly"`
}

func (h *Handler) GetProfile(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}
	user, err := h.repo.GetAppUser(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
		return
	}
	c.JSON(http.StatusOK, appUserResponse(user))
}

func (h *Handler) UpdateProfile(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req profileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	user, err := h.repo.GetAppUser(ctx, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
		return
	}

	if req.Nickname != "" {
		user.Nickname = req.Nickname
	}
	if req.AvatarURL != "" {
		user.AvatarURL = req.AvatarURL
	}
	if req.Bio != "" {
		user.Bio = req.Bio
	}
	if req.Gender != "" {
		user.Gender = req.Gender
	}
	if req.Country != "" {
		user.Country = req.Country
	}
	if req.Language != "" {
		user.Language = req.Language
	}

	if err := h.repo.UpdateAppUser(ctx, user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, appUserResponse(user))
}

func (h *Handler) UpdatePassword(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req passwordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	user, err := h.repo.GetAppUser(ctx, userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
		return
	}
	if user.IsGuest {
		c.JSON(http.StatusBadRequest, gin.H{"message": "guest accounts cannot set password"})
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.CurrentPassword)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "current password incorrect"})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to hash password"})
		return
	}
	if err := h.repo.UpdateAppUserPassword(ctx, userID, string(hash)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "password updated"})
}

func (h *Handler) GetSettings(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	settings, err := h.repo.GetUserSettings(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}

func (h *Handler) UpdateSettings(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req settingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	settings, err := h.repo.GetUserSettings(ctx, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	if req.NotifyNewChapter != nil {
		settings.NotifyNewChapter = *req.NotifyNewChapter
	}
	if req.NotifyPromo != nil {
		settings.NotifyPromo = *req.NotifyPromo
	}
	if req.NotifySystem != nil {
		settings.NotifySystem = *req.NotifySystem
	}
	if req.DownloadWifiOnly != nil {
		settings.DownloadWifiOnly = *req.DownloadWifiOnly
	}

	if err := h.repo.UpsertUserSettings(ctx, settings); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, settings)
}
