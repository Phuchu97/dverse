package middleware

import (
	"net/http"
	"strings"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

func CmsAuth(authSvc *auth.Service, cacheSvc *cache.RedisCache, repo *repository.Repository) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if header == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "missing authorization header"})
			return
		}
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "invalid authorization header"})
			return
		}
		claims, err := authSvc.ParseCmsToken(parts[1])
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "invalid or expired token"})
			return
		}
		userID, err := cacheSvc.GetSession(c.Request.Context(), claims.TokenID)
		if err != nil || userID != claims.CmsUserID {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "session expired"})
			return
		}

		ctx := c.Request.Context()
		user, err := repo.GetCmsUserByID(ctx, claims.CmsUserID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "user not found"})
			return
		}
		if user.Status != "active" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "account inactive"})
			return
		}
		claims.RoleID = user.RoleID
		if user.Role != nil {
			claims.RoleName = user.Role.Name
		}
		perms, _ := repo.GetPermissionsByRoleID(ctx, user.RoleID)
		cpIDs, _ := repo.GetCPIDsForCmsUser(ctx, user.ID)
		claims.Permissions = perms
		claims.CPIDs = cpIDs

		c.Set("cmsClaims", claims)
		c.Set("cmsUserID", claims.CmsUserID)
		c.Next()
	}
}

func RequirePermission(authSvc *auth.Service, permission string) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims, ok := c.Get("cmsClaims")
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "unauthorized"})
			return
		}
		cmsClaims := claims.(*auth.CmsClaims)
		if !authSvc.HasPermission(cmsClaims, permission) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"message": "permission denied"})
			return
		}
		c.Next()
	}
}

func RequireAnyPermission(authSvc *auth.Service, permissions ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims, ok := c.Get("cmsClaims")
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "unauthorized"})
			return
		}
		cmsClaims := claims.(*auth.CmsClaims)
		for _, permission := range permissions {
			if authSvc.HasPermission(cmsClaims, permission) {
				c.Next()
				return
			}
		}
		c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"message": "permission denied"})
	}
}

func GetCmsClaims(c *gin.Context) *auth.CmsClaims {
	claims, _ := c.Get("cmsClaims")
	if claims == nil {
		return nil
	}
	return claims.(*auth.CmsClaims)
}
