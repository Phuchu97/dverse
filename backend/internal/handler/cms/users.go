package cms

import (
	"net/http"
	"strconv"

	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type AppUserHandler struct {
	repo *repository.Repository
}

func NewAppUserHandler(repo *repository.Repository) *AppUserHandler {
	return &AppUserHandler{repo: repo}
}

type appUserListRequest struct {
	Status  string `json:"status"`
	Search  string `json:"search"`
	Page    int    `json:"page"`
	PerPage int    `json:"perPage"`
}

func (h *AppUserHandler) List(c *gin.Context) {
	var req appUserListRequest
	_ = c.ShouldBindJSON(&req)
	offset := 0
	if req.Page > 1 && req.PerPage > 0 {
		offset = (req.Page - 1) * req.PerPage
	}
	items, total, err := h.repo.ListAppUsers(c.Request.Context(), repository.AppUserFilter{
		Status: req.Status, Search: req.Search, Limit: req.PerPage, Offset: offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

func (h *AppUserHandler) Get(c *gin.Context) {
	u, err := h.repo.GetAppUser(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	c.JSON(http.StatusOK, u)
}

type statusRequest struct {
	Status string `json:"status" binding:"required"`
}

func (h *AppUserHandler) UpdateStatus(c *gin.Context) {
	var req statusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.UpdateAppUserStatus(c.Request.Context(), c.Param("id"), req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

type banRequest struct {
	Reason      string `json:"reason"`
	BanType     string `json:"banType"`
	BannedUntil string `json:"bannedUntil"`
}

func (h *AppUserHandler) Ban(c *gin.Context) {
	var req banRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	claims := middleware.GetCmsClaims(c)
	banType := req.BanType
	if banType == "" {
		banType = "permanent"
	}
	ban := &models.UserBan{
		UserID:   c.Param("id"),
		Reason:   req.Reason,
		BanType:  banType,
		BannedBy: &claims.CmsUserID,
	}
	if err := h.repo.CreateUserBan(c.Request.Context(), ban); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	_ = h.repo.UpdateAppUserStatus(c.Request.Context(), c.Param("id"), "banned")
	c.JSON(http.StatusCreated, ban)
}

type CmsUserHandler struct {
	repo *repository.Repository
}

func NewCmsUserHandler(repo *repository.Repository) *CmsUserHandler {
	return &CmsUserHandler{repo: repo}
}

func (h *CmsUserHandler) List(c *gin.Context) {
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
	items, total, err := h.repo.ListCmsUsers(c.Request.Context(), repository.CmsUserFilter{
		Search: c.Query("search"),
		RoleID: c.Query("roleId"),
		Status: c.Query("status"),
		Limit:  perPage,
		Offset: offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

type cmsUserRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password"`
	RoleID   string `json:"roleId" binding:"required"`
	Status   string `json:"status"`
}

func (h *CmsUserHandler) Create(c *gin.Context) {
	var req cmsUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "hash error"})
		return
	}
	status := req.Status
	if status == "" {
		status = "active"
	}
	user := &models.CmsUser{
		Name: req.Name, Email: req.Email, PasswordHash: string(hash),
		RoleID: req.RoleID, Status: status,
	}
	if err := h.repo.CreateCmsUser(c.Request.Context(), user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	user.PasswordHash = ""
	c.JSON(http.StatusCreated, user)
}

type cpAssignRequest struct {
	CPIDs []string `json:"cpIds"`
}

func (h *CmsUserHandler) SetCPAssignments(c *gin.Context) {
	var req cpAssignRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetCmsUserCPAssignments(c.Request.Context(), c.Param("id"), req.CPIDs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

type RoleHandler struct {
	repo  *repository.Repository
	cache *cache.RedisCache
}

func NewRoleHandler(repo *repository.Repository, cacheSvc *cache.RedisCache) *RoleHandler {
	return &RoleHandler{repo: repo, cache: cacheSvc}
}

func (h *RoleHandler) List(c *gin.Context) {
	items, err := h.repo.ListRoles(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

func (h *RoleHandler) ListPermissions(c *gin.Context) {
	items, err := h.repo.ListPermissions(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}

type rolePermsRequest struct {
	PermissionIDs []string `json:"permissionIds" binding:"required"`
}

func (h *RoleHandler) SetPermissions(c *gin.Context) {
	var req rolePermsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.SetRolePermissions(c.Request.Context(), c.Param("id"), req.PermissionIDs); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	userIDs, err := h.repo.ListCmsUserIDsByRoleID(c.Request.Context(), c.Param("id"))
	if err == nil {
		for _, uid := range userIDs {
			_ = h.cache.DeleteAllUserSessions(c.Request.Context(), uid)
		}
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *CmsUserHandler) Update(c *gin.Context) {
	user, err := h.repo.GetCmsUserByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	var req cmsUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.Name != "" {
		user.Name = req.Name
	}
	if req.Email != "" {
		user.Email = req.Email
	}
	if req.RoleID != "" {
		user.RoleID = req.RoleID
	}
	if req.Status != "" {
		user.Status = req.Status
	}
	if err := h.repo.UpdateCmsUser(c.Request.Context(), user); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	user.PasswordHash = ""
	c.JSON(http.StatusOK, user)
}

func (h *CmsUserHandler) PatchStatus(c *gin.Context) {
	var req statusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if err := h.repo.UpdateCmsUserStatus(c.Request.Context(), c.Param("id"), req.Status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

type resetPasswordRequest struct {
	Password string `json:"password" binding:"required,min=6"`
}

func (h *CmsUserHandler) ResetPassword(c *gin.Context) {
	var req resetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": "hash error"})
		return
	}
	if err := h.repo.UpdateCmsUserPassword(c.Request.Context(), c.Param("id"), string(hash)); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "password reset"})
}

func (h *CmsUserHandler) GetCPAssignments(c *gin.Context) {
	ids, err := h.repo.GetCmsUserCPIDs(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"cpIds": ids})
}

type roleRequest struct {
	Name string `json:"name" binding:"required"`
}

func (h *RoleHandler) Create(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims.RoleName != "Super Admin" {
		c.JSON(http.StatusForbidden, gin.H{"message": "super admin only"})
		return
	}
	var req roleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	role := &models.Role{Name: req.Name, IsCustom: true}
	if err := h.repo.CreateRole(c.Request.Context(), role); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, role)
}

func (h *RoleHandler) Update(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims.RoleName != "Super Admin" {
		c.JSON(http.StatusForbidden, gin.H{"message": "super admin only"})
		return
	}
	role, err := h.repo.GetRole(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	var req roleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	role.Name = req.Name
	if err := h.repo.UpdateRole(c.Request.Context(), role); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, role)
}

func (h *RoleHandler) Delete(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	if claims.RoleName != "Super Admin" {
		c.JSON(http.StatusForbidden, gin.H{"message": "super admin only"})
		return
	}
	if err := h.repo.DeleteRole(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *RoleHandler) PermissionsMatrix(c *gin.Context) {
	m, err := h.repo.GetRolePermissionsMap(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, m)
}
