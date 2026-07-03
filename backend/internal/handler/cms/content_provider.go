package cms

import (
	"net/http"
	"strconv"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
	"github.com/lib/pq"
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
	items, total, err := h.repo.ListContentProvidersFiltered(c.Request.Context(), filter, repository.CPFilter{
		Status: c.Query("status"),
		Search: c.Query("search"),
		Limit:  perPage,
		Offset: offset,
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
	Name                string   `json:"name" binding:"required"`
	LogoURL             string   `json:"logoUrl"`
	ContactEmail        string   `json:"contactEmail"`
	ContactPhone        string   `json:"contactPhone"`
	RevenueSharePercent *float64 `json:"revenueSharePercent"`
	ContractFileURL     string   `json:"contractFileUrl"`
	Status              string   `json:"status"`
	SpecialtyTags       []string `json:"specialtyTags"`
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
	cp := &models.ContentProvider{
		Name:                req.Name,
		LogoURL:             req.LogoURL,
		ContactEmail:        req.ContactEmail,
		ContactPhone:        req.ContactPhone,
		RevenueSharePercent: req.RevenueSharePercent,
		ContractFileURL:     req.ContractFileURL,
		Status:              status,
		SpecialtyTags:       pq.StringArray(req.SpecialtyTags),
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
	if req.LogoURL != "" {
		cp.LogoURL = req.LogoURL
	}
	cp.ContactEmail = req.ContactEmail
	cp.ContactPhone = req.ContactPhone
	if req.RevenueSharePercent != nil {
		cp.RevenueSharePercent = req.RevenueSharePercent
	}
	if req.Status != "" {
		cp.Status = req.Status
	}
	if req.SpecialtyTags != nil {
		cp.SpecialtyTags = pq.StringArray(req.SpecialtyTags)
	}
	if err := h.repo.UpdateContentProvider(c.Request.Context(), cp); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, cp)
}
