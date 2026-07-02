package auth

import (
	"errors"
	"time"

	"github.com/dverse/backend/internal/config"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type CmsClaims struct {
	CmsUserID   string   `json:"cmsUserId"`
	Email       string   `json:"email"`
	RoleID      string   `json:"roleId"`
	RoleName    string   `json:"roleName"`
	Permissions []string `json:"permissions"`
	CPIDs       []string `json:"cpIds"`
	TokenID     string   `json:"jti"`
	jwt.RegisteredClaims
}

type Service struct {
	secret string
	expiry time.Duration
}

func NewService(cfg *config.Config) *Service {
	return &Service{secret: cfg.JWTSecret, expiry: cfg.JWTExpiry}
}

func (s *Service) GenerateCmsToken(cmsUserID, email, roleID, roleName string, permissions, cpIDs []string) (string, string, time.Time, error) {
	tokenID := uuid.New().String()
	expiresAt := time.Now().Add(s.expiry)

	claims := CmsClaims{
		CmsUserID:   cmsUserID,
		Email:       email,
		RoleID:      roleID,
		RoleName:    roleName,
		Permissions: permissions,
		CPIDs:       cpIDs,
		TokenID:     tokenID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expiresAt),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			ID:        tokenID,
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString([]byte(s.secret))
	if err != nil {
		return "", "", time.Time{}, err
	}
	return signed, tokenID, expiresAt, nil
}

func (s *Service) ParseCmsToken(tokenString string) (*CmsClaims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &CmsClaims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return []byte(s.secret), nil
	})
	if err != nil {
		return nil, err
	}
	claims, ok := token.Claims.(*CmsClaims)
	if !ok || !token.Valid {
		return nil, errors.New("invalid token")
	}
	return claims, nil
}

func (s *Service) HasPermission(claims *CmsClaims, code string) bool {
	for _, p := range claims.Permissions {
		if p == code {
			return true
		}
	}
	return false
}

func (s *Service) CanAccessCP(claims *CmsClaims, cpID string) bool {
	if claims.RoleName == "Super Admin" || claims.RoleName == "Admin" {
		return true
	}
	for _, id := range claims.CPIDs {
		if id == cpID {
			return true
		}
	}
	return false
}
