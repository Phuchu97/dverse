package cms

import (
	"net/http"
	"strconv"
	"time"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type ContentProviderHandler struct {
	repo *repository.Repository
}

func NewContentProviderHandler(repo *repository.Repository) *ContentProviderHandler {
	return &ContentProviderHandler{repo: repo}
}

func canAccessCP(claims *auth.CmsClaims, cpID string) bool {
	if claims == nil {
		return false
	}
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

func (h *ContentProviderHandler) List(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	filter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("perPage", "20"))
	if perPage <= 0 {
		perPage = 20
	}
	if perPage > 100 {
		perPage = 100
	}
	offset := 0
	if page > 1 {
		offset = (page - 1) * perPage
	}
	var dateFrom, dateTo *time.Time
	if v := c.Query("dateFrom"); v != "" {
		if t, err := time.Parse("2006-01-02", v); err == nil {
			dateFrom = &t
		} else if t, err := time.Parse(time.RFC3339, v); err == nil {
			dateFrom = &t
		}
	}
	if v := c.Query("dateTo"); v != "" {
		if t, err := time.Parse("2006-01-02", v); err == nil {
			end := t.Add(24*time.Hour - time.Nanosecond)
			dateTo = &end
		} else if t, err := time.Parse(time.RFC3339, v); err == nil {
			dateTo = &t
		}
	}
	items, total, err := h.repo.ListContentProvidersFiltered(c.Request.Context(), filter, repository.CPFilter{
		Status:       c.Query("status"),
		Search:       c.Query("search"),
		ContactEmail: c.Query("contactEmail"),
		DateFrom:     dateFrom,
		DateTo:       dateTo,
		Limit:        perPage,
		Offset:       offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

func (h *ContentProviderHandler) Get(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	cp, err := h.repo.GetContentProvider(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	if !canAccessCP(claims, cp.ID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	c.JSON(http.StatusOK, cp)
}

type cpRequest struct {
	Name                string                 `json:"name" binding:"required"`
	LogoURL             string                 `json:"logoUrl"`
	ContactEmail        string                 `json:"contactEmail"`
	ContactPhone        string                 `json:"contactPhone"`
	RevenueSharePercent *float64               `json:"revenueSharePercent"`
	BankAccountInfo     *models.BankAccountInfo `json:"bankAccountInfo"`
	ContractFileURL     string                 `json:"contractFileUrl"`
	ContractExpireAt    *string                `json:"contractExpireAt"`
	Status              string                 `json:"status"`
}

func parseContractExpireAt(raw *string) (*time.Time, error) {
	if raw == nil || *raw == "" {
		return nil, nil
	}
	t, err := time.Parse("2006-01-02", *raw)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (h *ContentProviderHandler) Create(c *gin.Context) {
	var req cpRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	status := req.Status
	if status == "" {
		status = "active"
	}
	expireAt, err := parseContractExpireAt(req.ContractExpireAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid contractExpireAt"})
		return
	}
	cp := &models.ContentProvider{
		Name:                req.Name,
		LogoURL:             req.LogoURL,
		ContactEmail:        req.ContactEmail,
		ContactPhone:        req.ContactPhone,
		RevenueSharePercent: req.RevenueSharePercent,
		BankAccountInfo:     req.BankAccountInfo,
		ContractFileURL:     req.ContractFileURL,
		ContractExpireAt:    expireAt,
		Status:              status,
	}
	if err := h.repo.CreateContentProvider(c.Request.Context(), cp); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, cp)
}

func (h *ContentProviderHandler) Update(c *gin.Context) {
	cp, err := h.repo.GetContentProvider(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	var req cpRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.Name != "" {
		cp.Name = req.Name
	}
	cp.LogoURL = req.LogoURL
	cp.ContactEmail = req.ContactEmail
	cp.ContactPhone = req.ContactPhone
	if req.RevenueSharePercent != nil {
		cp.RevenueSharePercent = req.RevenueSharePercent
	}
	cp.BankAccountInfo = req.BankAccountInfo
	cp.ContractFileURL = req.ContractFileURL
	expireAt, err := parseContractExpireAt(req.ContractExpireAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid contractExpireAt"})
		return
	}
	cp.ContractExpireAt = expireAt
	if req.Status != "" {
		cp.Status = req.Status
	}
	if err := h.repo.UpdateContentProvider(c.Request.Context(), cp); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cp)
}
