package app

import (
	"net/http"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type loginRequest struct {
	Email    string `json:"email"`
	Phone    string `json:"phone"`
	Password string `json:"password" binding:"required,min=6"`
}

type registerRequest struct {
	Email    string `json:"email"`
	Phone    string `json:"phone"`
	Password string `json:"password" binding:"required,min=6"`
	Nickname string `json:"nickname"`
}

type refreshRequest struct {
	RefreshToken string `json:"refreshToken" binding:"required"`
}

func (h *Handler) Guest(c *gin.Context) {
	user, err := h.repo.CreateGuestUser(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.issueTokens(c, user)
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.Email == "" && req.Phone == "" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "email or phone required"})
		return
	}

	ctx := c.Request.Context()
	var user *models.AppUser
	var err error
	if req.Email != "" {
		user, err = h.repo.GetAppUserByEmail(ctx, req.Email)
	} else {
		user, err = h.repo.GetAppUserByPhone(ctx, req.Phone)
	}
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid credentials"})
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid credentials"})
		return
	}

	_ = h.repo.UpdateAppUserLastLogin(ctx, user.ID)
	h.maybeMergeGuest(c, user.ID)
	h.issueTokens(c, user)
}

func (h *Handler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.Email == "" && req.Phone == "" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "email or phone required"})
		return
	}

	ctx := c.Request.Context()
	if req.Email != "" {
		if _, err := h.repo.GetAppUserByEmail(ctx, req.Email); err == nil {
			c.JSON(http.StatusConflict, gin.H{"message": "email already registered"})
			return
		}
	}
	if req.Phone != "" {
		if _, err := h.repo.GetAppUserByPhone(ctx, req.Phone); err == nil {
			c.JSON(http.StatusConflict, gin.H{"message": "phone already registered"})
			return
		}
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to hash password"})
		return
	}

	nickname := req.Nickname
	if nickname == "" {
		if req.Email != "" {
			nickname = req.Email
		} else {
			nickname = req.Phone
		}
	}

	user := &models.AppUser{
		Nickname:     nickname,
		PasswordHash: string(hash),
		Source:       "email",
	}
	if req.Email != "" {
		user.Email = &req.Email
	}
	if req.Phone != "" {
		user.Phone = &req.Phone
	}
	if err := h.repo.CreateAppUser(ctx, user); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	_ = h.repo.UpdateAppUserLastLogin(ctx, user.ID)
	h.maybeMergeGuest(c, user.ID)
	h.issueTokens(c, user)
}

func (h *Handler) Refresh(c *gin.Context) {
	var req refreshRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	ctx := c.Request.Context()
	hash := auth.HashRefreshToken(req.RefreshToken)
	rt, err := h.repo.GetRefreshToken(ctx, hash)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid refresh token"})
		return
	}

	user, err := h.repo.GetAppUser(ctx, rt.UserID)
	if err != nil || user.Status != "active" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "user not found"})
		return
	}

	_ = h.repo.RevokeRefreshToken(ctx, hash)
	h.issueTokens(c, user)
}

func (h *Handler) Me(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "unauthorized"})
		return
	}
	user, err := h.repo.GetAppUser(c.Request.Context(), userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
		return
	}
	c.JSON(http.StatusOK, appUserResponse(user))
}

func (h *Handler) Logout(c *gin.Context) {
	claims := middleware.GetAppClaims(c)
	if claims != nil {
		_ = h.cache.DeleteAppSession(c.Request.Context(), claims.TokenID)
	}
	c.JSON(http.StatusOK, gin.H{"message": "logged out"})
}
