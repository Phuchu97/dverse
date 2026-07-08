package cms

import (
	"bufio"
	"encoding/csv"
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

type ModerationHandler struct {
	repo *repository.Repository
}

func NewModerationHandler(repo *repository.Repository) *ModerationHandler {
	return &ModerationHandler{repo: repo}
}

type reportPatchRequest struct {
	Status     string `json:"status" binding:"required"`
	AdminNotes string `json:"adminNotes"`
}

type forbiddenWordRequest struct {
	Word     string `json:"word" binding:"required"`
	IsActive *bool  `json:"isActive"`
}

type forbiddenWordImportRequest struct {
	Words []string `json:"words"`
}

func parseModerationListQuery(c *gin.Context) (page, perPage int) {
	page, _ = strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ = strconv.Atoi(c.DefaultQuery("perPage", "20"))
	if page <= 0 {
		page = 1
	}
	if perPage <= 0 {
		perPage = 20
	}
	return page, perPage
}

func (h *ModerationHandler) syncProfanity(c *gin.Context) {
	words, err := h.repo.ListActiveForbiddenWordStrings(c.Request.Context())
	if err != nil {
		return
	}
	service.ReloadProfanityWords(words)
}

func (h *ModerationHandler) ListReports(c *gin.Context) {
	page, perPage := parseModerationListQuery(c)
	items, total, err := h.repo.ListReports(c.Request.Context(), repository.ModerationListFilter{
		Search:     c.Query("search"),
		Status:     c.Query("status"),
		EntityType: c.Query("entityType"),
		Limit:      perPage,
		Offset:     (page - 1) * perPage,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *ModerationHandler) GetReport(c *gin.Context) {
	item, err := h.repo.GetReport(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "report not found"})
		return
	}
	c.JSON(http.StatusOK, item)
}

func (h *ModerationHandler) PatchReport(c *gin.Context) {
	var req reportPatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	status := strings.TrimSpace(req.Status)
	if status != "pending" && status != "confirmed" && status != "dismissed" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "invalid status"})
		return
	}

	reviewerID := ""
	if claims := middleware.GetCmsClaims(c); claims != nil {
		reviewerID = claims.CmsUserID
	}
	report, err := h.repo.PatchReport(c.Request.Context(), c.Param("id"), status, strings.TrimSpace(req.AdminNotes), reviewerID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "report not found"})
		return
	}
	c.JSON(http.StatusOK, report)
}

func (h *ModerationHandler) ListForbiddenWords(c *gin.Context) {
	page, perPage := parseModerationListQuery(c)
	var active *bool
	if v := c.Query("active"); v != "" {
		b := v == "true" || v == "1"
		active = &b
	}
	items, total, err := h.repo.ListForbiddenWords(c.Request.Context(), repository.ForbiddenWordListFilter{
		Search: c.Query("search"),
		Active: active,
		Limit:  perPage,
		Offset: (page - 1) * perPage,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total, "page": page, "perPage": perPage})
}

func (h *ModerationHandler) CreateForbiddenWord(c *gin.Context) {
	var req forbiddenWordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	active := true
	if req.IsActive != nil {
		active = *req.IsActive
	}
	item := &models.ForbiddenWord{
		Word:     strings.TrimSpace(req.Word),
		IsActive: active,
	}
	if err := h.repo.CreateForbiddenWord(c.Request.Context(), item); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	h.syncProfanity(c)
	c.JSON(http.StatusCreated, item)
}

func (h *ModerationHandler) UpdateForbiddenWord(c *gin.Context) {
	var req forbiddenWordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	active := true
	if req.IsActive != nil {
		active = *req.IsActive
	}
	if err := h.repo.UpdateForbiddenWord(c.Request.Context(), c.Param("id"), req.Word, active); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	h.syncProfanity(c)
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *ModerationHandler) DeleteForbiddenWord(c *gin.Context) {
	if err := h.repo.DeleteForbiddenWord(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.syncProfanity(c)
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *ModerationHandler) ImportForbiddenWords(c *gin.Context) {
	contentType := c.GetHeader("Content-Type")
	if strings.HasPrefix(contentType, "multipart/form-data") {
		h.importForbiddenWordsFile(c)
		return
	}

	var req forbiddenWordImportRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	words := req.Words
	if len(words) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "no words provided"})
		return
	}
	inserted, err := h.repo.ImportForbiddenWords(c.Request.Context(), words)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.syncProfanity(c)
	c.JSON(http.StatusOK, gin.H{"inserted": inserted})
}

func (h *ModerationHandler) importForbiddenWordsFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "file required"})
		return
	}
	f, err := file.Open()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	defer f.Close()

	words := extractWordsFromReader(f, strings.ToLower(file.Filename))
	if len(words) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"message": "no words found in file"})
		return
	}
	inserted, err := h.repo.ImportForbiddenWords(c.Request.Context(), words)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	h.syncProfanity(c)
	c.JSON(http.StatusOK, gin.H{"inserted": inserted})
}

func extractWordsFromReader(r io.Reader, filename string) []string {
	if strings.HasSuffix(filename, ".csv") {
		return extractWordsFromCSV(r)
	}
	return extractWordsFromLines(r)
}

func extractWordsFromLines(r io.Reader) []string {
	var words []string
	scanner := bufio.NewScanner(r)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		words = append(words, line)
	}
	return words
}

func extractWordsFromCSV(r io.Reader) []string {
	reader := csv.NewReader(r)
	reader.FieldsPerRecord = -1
	records, err := reader.ReadAll()
	if err != nil {
		return extractWordsFromLines(r)
	}
	var words []string
	for _, record := range records {
		if len(record) == 0 {
			continue
		}
		word := strings.TrimSpace(record[0])
		if word == "" || strings.EqualFold(word, "word") || strings.EqualFold(word, "từ") {
			continue
		}
		words = append(words, word)
	}
	return words
}
