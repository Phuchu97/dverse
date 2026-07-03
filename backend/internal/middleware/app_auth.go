package middleware

import (
	"net/http"
	"strings"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/gin-gonic/gin"
)

func AppAuth(authSvc *auth.Service, cacheSvc *cache.RedisCache) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if header == "" {
			c.Next()
			return
		}
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.Next()
			return
		}
		claims, err := authSvc.ParseAppToken(parts[1])
		if err != nil {
			c.Next()
			return
		}
		userID, err := cacheSvc.GetAppSession(c.Request.Context(), claims.TokenID)
		if err != nil || userID != claims.AppUserID {
			c.Next()
			return
		}
		c.Set("appClaims", claims)
		c.Set("appUserID", claims.AppUserID)
		c.Set("isGuest", claims.IsGuest)
		c.Next()
	}
}

func RequireAppAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		if _, ok := c.Get("appUserID"); !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
			return
		}
		c.Next()
	}
}

func RequireRegisteredUser() gin.HandlerFunc {
	return func(c *gin.Context) {
		isGuest, _ := c.Get("isGuest")
		if isGuest == nil || isGuest.(bool) {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"message": "registered account required"})
			return
		}
		c.Next()
	}
}

func GetAppClaims(c *gin.Context) *auth.AppClaims {
	claims, _ := c.Get("appClaims")
	if claims == nil {
		return nil
	}
	return claims.(*auth.AppClaims)
}

func GetAppUserID(c *gin.Context) string {
	id, _ := c.Get("appUserID")
	if id == nil {
		return ""
	}
	return id.(string)
}
