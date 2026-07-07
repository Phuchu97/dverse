package cms

import (
	"net/http"
	"time"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

const (
	maxLoginAttempts = 5
	loginLockDuration = 15 * time.Minute
)

type AuthHandler struct {
	repo    *repository.Repository
	authSvc *auth.Service
	cache   *cache.RedisCache
}

func NewAuthHandler(repo *repository.Repository, authSvc *auth.Service, cacheSvc *cache.RedisCache) *AuthHandler {
	return &AuthHandler{repo: repo, authSvc: authSvc, cache: cacheSvc}
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	ctx := c.Request.Context()
	ip := c.ClientIP()
	ua := c.GetHeader("User-Agent")

	locked, _ := h.cache.IsLoginLocked(ctx, req.Email)
	if locked {
		c.JSON(http.StatusTooManyRequests, gin.H{"message": "account temporarily locked, try again in 15 minutes"})
		return
	}

	user, err := h.repo.GetCmsUserByEmail(ctx, req.Email)
	passwordOK := err == nil && bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)) == nil
	if err != nil || !passwordOK {
		nowLocked, _ := h.cache.RecordLoginFailure(ctx, req.Email, maxLoginAttempts, loginLockDuration)
		uid := (*string)(nil)
		if user != nil {
			uid = &user.ID
		}
		_ = h.repo.CreateLoginLog(ctx, &models.CmsLoginLog{
			CmsUserID: uid, Email: req.Email, IP: ip, UserAgent: ua, Success: false,
		})
		if nowLocked {
			c.JSON(http.StatusTooManyRequests, gin.H{"message": "too many failed attempts, account locked for 15 minutes"})
			return
		}
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid email or password"})
		return
	}

	_ = h.cache.ClearLoginFailures(ctx, req.Email)
	_ = h.repo.CreateLoginLog(ctx, &models.CmsLoginLog{
		CmsUserID: &user.ID, Email: req.Email, IP: ip, UserAgent: ua, Success: true,
	})

	perms, _ := h.repo.GetPermissionsByRoleID(ctx, user.RoleID)
	cpIDs, _ := h.repo.GetCPIDsForCmsUser(ctx, user.ID)
	roleName := ""
	if user.Role != nil {
		roleName = user.Role.Name
	}
	token, tokenID, expiresAt, err := h.authSvc.GenerateCmsToken(user.ID, user.Email, user.RoleID, roleName, perms, cpIDs)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "failed to generate token"})
		return
	}
	_ = h.cache.SetSession(ctx, tokenID, user.ID, time.Until(expiresAt))
	c.JSON(http.StatusOK, gin.H{
		"accessToken": token,
		"user": gin.H{
			"id":          user.ID,
			"name":        user.Name,
			"email":       user.Email,
			"role":        roleName,
			"permissions": perms,
			"cpIds":       cpIDs,
			"exp":         expiresAt.UnixMilli(),
		},
	})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims != nil {
		_ = h.cache.DeleteSession(c.Request.Context(), claims.TokenID)
	}
	c.JSON(http.StatusOK, gin.H{"message": "logged out"})
}

func (h *AuthHandler) LogoutAll(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "unauthorized"})
		return
	}
	_ = h.cache.DeleteAllUserSessions(c.Request.Context(), claims.CmsUserID)
	c.JSON(http.StatusOK, gin.H{"message": "all sessions revoked"})
}

func (h *AuthHandler) Me(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims == nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "unauthorized"})
		return
	}
	user, err := h.repo.GetCmsUserByID(c.Request.Context(), claims.CmsUserID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "user not found"})
		return
	}
	roleName := claims.RoleName
	if user.Role != nil {
		roleName = user.Role.Name
	}
	c.JSON(http.StatusOK, gin.H{
		"id":          user.ID,
		"name":        user.Name,
		"email":       user.Email,
		"avatarUrl":   user.AvatarURL,
		"role":        roleName,
		"permissions": claims.Permissions,
		"cpIds":       claims.CPIDs,
	})
}
