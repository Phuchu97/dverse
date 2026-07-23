package cms

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/lib/pq"
)

type SeriesHandler struct {
	repo     *repository.Repository
	notifSvc *service.NotificationService
}

func NewSeriesHandler(repo *repository.Repository, notifSvc *service.NotificationService) *SeriesHandler {
	return &SeriesHandler{repo: repo, notifSvc: notifSvc}
}

type seriesListRequest struct {
	CPID       string   `json:"cpId"`
	Status     string   `json:"status"`
	Search     string   `json:"search"`
	GenreID    string   `json:"genreId"`
	GenreIDs   []string `json:"genreIds"`
	TropeIDs   []string `json:"tropeIds"`
	MoodIDs    []string `json:"moodIds"`
	Format     string   `json:"format"`
	DateFrom   string   `json:"dateFrom"`
	DateTo     string   `json:"dateTo"`
	IsArchived *bool    `json:"isArchived"`
	Sort       string   `json:"sort"`
	Page       int      `json:"page"`
	PerPage    int      `json:"perPage"`
}

func (h *SeriesHandler) List(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	var req seriesListRequest
	_ = c.ShouldBindJSON(&req)
	cpFilter := repository.CPFilterFromClaims(claims.RoleName, claims.CPIDs)
	if req.CPID != "" {
		if !canAccessCP(claims, req.CPID) {
			c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
			return
		}
		cpFilter = []string{req.CPID}
	}
	offset := 0
	if req.Page > 1 && req.PerPage > 0 {
		offset = (req.Page - 1) * req.PerPage
	}
	var dateFrom, dateTo *time.Time
	if req.DateFrom != "" {
		if t, err := time.Parse(time.RFC3339, req.DateFrom); err == nil {
			dateFrom = &t
		}
	}
	if req.DateTo != "" {
		if t, err := time.Parse(time.RFC3339, req.DateTo); err == nil {
			dateTo = &t
		}
	}
	items, total, err := h.repo.ListSeries(c.Request.Context(), repository.SeriesFilter{
		CPIDs: cpFilter, Status: req.Status, Search: req.Search, GenreID: req.GenreID,
		GenreIDs: req.GenreIDs, TropeIDs: req.TropeIDs, MoodIDs: req.MoodIDs,
		Format: req.Format, DateFrom: dateFrom, DateTo: dateTo,
		IsArchived: req.IsArchived, Sort: req.Sort,
		Limit: req.PerPage, Offset: offset,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"items": items, "total": total})
}

func (h *SeriesHandler) Get(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	c.JSON(http.StatusOK, s)
}

type seriesRequest struct {
	ContentProviderID  string   `json:"contentProviderId" binding:"required"`
	TitleVN            string   `json:"titleVn" binding:"required"`
	TitleEN            string   `json:"titleEn"`
	Slug               string   `json:"slug"`
	Author             string   `json:"author"`
	AuthorID           *string  `json:"authorId"`
	Artist             string   `json:"artist"`
	Publisher          string   `json:"publisher"`
	PublisherID        *string  `json:"publisherId"`
	OriginCountryID    *string  `json:"originCountryId"`
	SynopsisVN         string   `json:"synopsisVn"`
	SynopsisEN         string   `json:"synopsisEn"`
	ThumbnailURL       string   `json:"thumbnailUrl"`
	BannerURL          string   `json:"bannerUrl"`
	Status             string   `json:"status"`
	Type               string   `json:"type"`
	Format             string   `json:"format"`
	AgeRating          string   `json:"ageRating"`
	ContentWarning     []string `json:"contentWarning"`
	GenreIDs           []string `json:"genreIds"`
	TropeIDs           []string `json:"tropeIds"`
	MoodIDs            []string `json:"moodIds"`
	TranslatorIDs      []string `json:"translatorIds"`
	SeoSlug            string   `json:"seoSlug"`
	SeoMetaDescription string   `json:"seoMetaDescription"`
}

func (h *SeriesHandler) Create(c *gin.Context) {
	claims := middleware.GetCmsClaims(c)
	var req seriesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if !canAccessCP(claims, req.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	slug := req.Slug
	if slug == "" {
		slug = strings.ToLower(strings.ReplaceAll(req.TitleVN, " ", "-")) + "-" + uuid.New().String()[:8]
	}
	if err := service.ValidateSlugUnique(c.Request.Context(), h.repo, slug, ""); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	status := req.Status
	if status == "" {
		status = "ongoing"
	}
	if err := service.ValidateSeriesStatus(status); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	format := req.Format
	if format == "" {
		format = "manga"
	}
	format = service.NormalizeContentFormat(format)
	if err := service.ValidateContentFormat(format); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	seriesType := service.NormalizeSeriesType(req.Type)
	if err := service.ValidateSeriesType(seriesType); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	s := &models.Series{
		ContentProviderID:  req.ContentProviderID,
		TitleVN:            req.TitleVN,
		TitleEN:            req.TitleEN,
		Slug:               slug,
		Author:             req.Author,
		AuthorID:           req.AuthorID,
		Artist:             req.Artist,
		Publisher:          req.Publisher,
		PublisherID:        req.PublisherID,
		OriginCountryID:    req.OriginCountryID,
		SynopsisVN:         req.SynopsisVN,
		SynopsisEN:         req.SynopsisEN,
		ThumbnailURL:       req.ThumbnailURL,
		BannerURL:          req.BannerURL,
		Status:             status,
		Type:               seriesType,
		Format:             format,
		AgeRating:          req.AgeRating,
		ContentWarning:     pq.StringArray(req.ContentWarning),
		GenreIDs:           req.GenreIDs,
		TropeIDs:           req.TropeIDs,
		MoodIDs:            req.MoodIDs,
		TranslatorIDs:      req.TranslatorIDs,
		SeoSlug:            req.SeoSlug,
		SeoMetaDescription: req.SeoMetaDescription,
		CommentEnabled:     true,
	}
	_ = h.repo.ResolveSeriesMetadataNames(c.Request.Context(), s)
	if err := h.repo.CreateSeries(c.Request.Context(), s); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	actorID := claims.CmsUserID
	if service.IsOneshotSeries(s) {
		ch := &models.Chapter{
			SeriesID:      s.ID,
			TitleVN:       s.TitleVN,
			ChapterNumber: 1,
			Format:        s.Format,
			Status:        "draft",
			UnlockType:    "free",
			CreatedBy:     &actorID,
		}
		if err := h.repo.CreateChapter(c.Request.Context(), ch); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "series created but oneshot chapter failed: " + err.Error()})
			return
		}
	}
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "create", &actorID, req)
	c.JSON(http.StatusCreated, s)
}

func (h *SeriesHandler) Update(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	var req seriesRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if req.TitleVN != "" {
		s.TitleVN = req.TitleVN
	}
	if req.TitleEN != "" {
		s.TitleEN = req.TitleEN
	}
	if req.Author != "" {
		s.Author = req.Author
	}
	if req.AuthorID != nil {
		s.AuthorID = req.AuthorID
	}
	if req.Publisher != "" {
		s.Publisher = req.Publisher
	}
	if req.PublisherID != nil {
		s.PublisherID = req.PublisherID
	}
	if req.OriginCountryID != nil {
		s.OriginCountryID = req.OriginCountryID
	}
	if req.SynopsisVN != "" {
		s.SynopsisVN = req.SynopsisVN
	}
	if req.ThumbnailURL != "" {
		s.ThumbnailURL = req.ThumbnailURL
	}
	prevStatus := s.Status
	if req.Status != "" {
		s.Status = req.Status
	}
	if req.GenreIDs != nil {
		s.GenreIDs = req.GenreIDs
	}
	if req.TropeIDs != nil {
		s.TropeIDs = req.TropeIDs
	}
	if req.MoodIDs != nil {
		s.MoodIDs = req.MoodIDs
	}
	if req.TranslatorIDs != nil {
		s.TranslatorIDs = req.TranslatorIDs
	}
	_ = h.repo.ResolveSeriesMetadataNames(c.Request.Context(), s)
	if err := h.repo.UpdateSeries(c.Request.Context(), s); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}
	if h.notifSvc != nil && prevStatus != "completed" && s.Status == "completed" {
		seriesID, title, slug := s.ID, s.TitleVN, s.Slug
		go func() {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
			defer cancel()
			h.notifSvc.OnSeriesCompleted(ctx, seriesID, title, slug)
		}()
	}
	c.JSON(http.StatusOK, s)
}

func (h *SeriesHandler) Delete(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	if err := h.repo.SoftDeleteSeries(c.Request.Context(), s.ID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "delete", &actorID, nil)
	c.Status(http.StatusNoContent)
}

func (h *SeriesHandler) Archive(c *gin.Context) {
	s, err := h.repo.GetSeries(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "not found"})
		return
	}
	claims := middleware.GetCmsClaims(c)
	if !canAccessCP(claims, s.ContentProviderID) {
		c.JSON(http.StatusForbidden, gin.H{"message": "forbidden"})
		return
	}
	s.IsArchived = true
	now := time.Now()
	s.UpdatedAt = &now
	_ = h.repo.UpdateSeries(c.Request.Context(), s)
	actorID := claims.CmsUserID
	_ = h.repo.CreateAuditLog(c.Request.Context(), "series", s.ID, "archive", &actorID, nil)
	c.JSON(http.StatusOK, s)
}
