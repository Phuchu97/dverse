package app

import (
	"fmt"
	"net/http"
	"time"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/config"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type Handler struct {
	repo    *repository.Repository
	authSvc *auth.Service
	cache   *cache.RedisCache
	cfg     *config.Config
}

func NewHandler(repo *repository.Repository, authSvc *auth.Service, cacheSvc *cache.RedisCache, cfg *config.Config) *Handler {
	return &Handler{repo: repo, authSvc: authSvc, cache: cacheSvc, cfg: cfg}
}

func (h *Handler) issueTokens(c *gin.Context, user *models.AppUser) {
	ctx := c.Request.Context()
	token, tokenID, expiresAt, err := h.authSvc.GenerateAppToken(user.ID, user.IsGuest)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to generate token"})
		return
	}
	_ = h.cache.SetAppSession(ctx, tokenID, user.ID, time.Until(expiresAt))

	rawRefresh, hash, err := auth.GenerateRefreshToken()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to generate refresh token"})
		return
	}
	expiresRefresh := time.Now().Add(auth.AppRefreshTokenExpiry)
	_, _ = h.repo.CreateRefreshToken(ctx, user.ID, hash, expiresRefresh)

	c.JSON(http.StatusOK, gin.H{
		"accessToken":  token,
		"refreshToken": rawRefresh,
		"expiresAt":    expiresAt.UnixMilli(),
		"user":         appUserResponse(user),
	})
}

func appUserResponse(u *models.AppUser) gin.H {
	resp := gin.H{
		"id":       u.ID,
		"nickname": u.Nickname,
		"isGuest":  u.IsGuest,
		"language": u.Language,
		"status":   u.Status,
	}
	if u.Email != nil {
		resp["email"] = *u.Email
	}
	if u.Phone != nil {
		resp["phone"] = *u.Phone
	}
	if u.AvatarURL != "" {
		resp["avatarUrl"] = u.AvatarURL
	}
	if u.Bio != "" {
		resp["bio"] = u.Bio
	}
	if u.Gender != "" {
		resp["gender"] = u.Gender
	}
	if u.Country != "" {
		resp["country"] = u.Country
	}
	if u.Birthday != nil {
		resp["birthday"] = u.Birthday.Format("2006-01-02")
	}
	return resp
}

func parsePagination(c *gin.Context) (limit, offset int) {
	limit = 20
	offset = 0
	if l := c.Query("limit"); l != "" {
		if n, err := parseIntDefault(l, 20); err == nil && n > 0 {
			limit = n
		}
	}
	if p := c.Query("page"); p != "" {
		if n, err := parseIntDefault(p, 1); err == nil && n > 0 {
			offset = (n - 1) * limit
		}
	}
	return limit, offset
}

func parseIntDefault(s string, def int) (int, error) {
	var n int
	_, err := fmt.Sscanf(s, "%d", &n)
	if err != nil {
		return def, err
	}
	return n, nil
}

func (h *Handler) maybeMergeGuest(c *gin.Context, userID string) {
	guestID := middleware.GetAppUserID(c)
	if guestID == "" || guestID == userID {
		return
	}
	_ = h.repo.MergeGuestData(c.Request.Context(), guestID, userID)
}
