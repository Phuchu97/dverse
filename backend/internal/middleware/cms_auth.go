package middleware

import (
	"net/http"
	"strings"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/gin-gonic/gin"
)

func CmsAuth(authSvc *auth.Service, cacheSvc *cache.RedisCache) gin.HandlerFunc {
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

func GetCmsClaims(c *gin.Context) *auth.CmsClaims {
	claims, _ := c.Get("cmsClaims")
	if claims == nil {
		return nil
	}
	return claims.(*auth.CmsClaims)
}
