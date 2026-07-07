package app

import (
	"context"
	"net/http"

	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/service"
	"github.com/gin-gonic/gin"
)

type commentRequest struct {
	Content  string  `json:"content" binding:"required,min=1,max=2000"`
	ParentID *string `json:"parentId"`
}

type reactionRequest struct {
	Reaction string `json:"reaction" binding:"required"`
}

func commentToResponse(c *models.Comment, reactionCount int64, replies []gin.H) gin.H {
	resp := gin.H{
		"id":            c.ID,
		"userId":        c.UserID,
		"content":       c.Content,
		"createdAt":     c.CreatedAt,
		"reactionCount": reactionCount,
		"replies":       replies,
	}
	if c.ChapterID != nil {
		resp["chapterId"] = *c.ChapterID
	}
	if c.SeriesID != nil {
		resp["seriesId"] = *c.SeriesID
	}
	if c.ParentID != nil {
		resp["parentId"] = *c.ParentID
	}
	if c.User != nil {
		resp["nickname"] = c.User.Nickname
		if c.User.AvatarURL != "" {
			resp["avatarUrl"] = c.User.AvatarURL
		}
	}
	if c.UpdatedAt != nil {
		resp["updatedAt"] = c.UpdatedAt
	}
	return resp
}

func (h *Handler) buildCommentResponse(ctx context.Context, c models.Comment) (gin.H, error) {
	reactionCount, err := h.repo.CountCommentReactions(ctx, c.ID)
	if err != nil {
		return nil, err
	}
	replyItems, err := h.repo.ListCommentReplies(ctx, c.ID)
	if err != nil {
		return nil, err
	}
	replies := make([]gin.H, 0, len(replyItems))
	for _, r := range replyItems {
		rc, err := h.repo.CountCommentReactions(ctx, r.ID)
		if err != nil {
			return nil, err
		}
		replies = append(replies, commentToResponse(&r, rc, nil))
	}
	return commentToResponse(&c, reactionCount, replies), nil
}

func (h *Handler) listCommentsResponse(c *gin.Context, items []models.Comment, total int64, limit, offset int, sort string) {
	ctx := c.Request.Context()
	enriched := make([]gin.H, 0, len(items))
	for _, item := range items {
		resp, err := h.buildCommentResponse(ctx, item)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
			return
		}
		enriched = append(enriched, resp)
	}

	c.JSON(http.StatusOK, gin.H{
		"items":  enriched,
		"total":  total,
		"limit":  limit,
		"offset": offset,
		"sort":   sort,
	})
}

func (h *Handler) ListComments(c *gin.Context) {
	chapterID := c.Param("id")
	limit, offset := parsePagination(c)
	sort := c.DefaultQuery("sort", "newest")
	if sort != "newest" && sort != "oldest" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "sort must be newest or oldest"})
		return
	}

	ctx := c.Request.Context()
	items, total, err := h.repo.ListCommentsByChapter(ctx, chapterID, limit, offset, sort)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	h.listCommentsResponse(c, items, total, limit, offset, sort)
}

func (h *Handler) ListSeriesComments(c *gin.Context) {
	seriesID := c.Param("seriesId")
	limit, offset := parsePagination(c)
	sort := c.DefaultQuery("sort", "newest")
	if sort != "newest" && sort != "oldest" {
		c.JSON(http.StatusBadRequest, gin.H{"message": "sort must be newest or oldest"})
		return
	}

	ctx := c.Request.Context()
	if _, err := h.repo.GetPublishedSeriesByID(ctx, seriesID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}

	items, total, err := h.repo.ListCommentsBySeries(ctx, seriesID, limit, offset, sort)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	h.listCommentsResponse(c, items, total, limit, offset, sort)
}

func (h *Handler) CreateComment(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	chapterID := c.Param("id")
	var req commentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	if service.ContainsProfanity(req.Content) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "comment contains inappropriate language"})
		return
	}

	ctx := c.Request.Context()
	chapter, err := h.repo.GetPublishedChapter(ctx, chapterID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "chapter not found"})
		return
	}

	series, err := h.repo.GetPublishedSeriesByID(ctx, chapter.SeriesID)
	if err != nil || !series.CommentEnabled {
		c.JSON(http.StatusForbidden, gin.H{"message": "comments are disabled for this series"})
		return
	}

	if req.ParentID != nil {
		parent, err := h.repo.GetComment(ctx, *req.ParentID)
		if err != nil || parent.ChapterID == nil || *parent.ChapterID != chapterID {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid parent comment"})
			return
		}
	}

	comment := &models.Comment{
		UserID:    userID,
		ChapterID: &chapterID,
		ParentID:  req.ParentID,
		Content:   req.Content,
	}
	if err := h.repo.CreateComment(ctx, comment); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	user, _ := h.repo.GetAppUser(ctx, userID)
	comment.User = user
	resp, err := h.buildCommentResponse(ctx, *comment)
	if err != nil {
		c.JSON(http.StatusCreated, comment)
		return
	}
	c.JSON(http.StatusCreated, resp)
}

func (h *Handler) CreateSeriesComment(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	seriesID := c.Param("seriesId")
	var req commentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	if service.ContainsProfanity(req.Content) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "comment contains inappropriate language"})
		return
	}

	ctx := c.Request.Context()
	series, err := h.repo.GetPublishedSeriesByID(ctx, seriesID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "series not found"})
		return
	}
	if !series.CommentEnabled {
		c.JSON(http.StatusForbidden, gin.H{"message": "comments are disabled for this series"})
		return
	}

	if req.ParentID != nil {
		parent, err := h.repo.GetComment(ctx, *req.ParentID)
		if err != nil || parent.SeriesID == nil || *parent.SeriesID != seriesID {
			c.JSON(http.StatusBadRequest, gin.H{"message": "invalid parent comment"})
			return
		}
	}

	comment := &models.Comment{
		UserID:   userID,
		SeriesID: &seriesID,
		ParentID: req.ParentID,
		Content:  req.Content,
	}
	if err := h.repo.CreateComment(ctx, comment); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	user, _ := h.repo.GetAppUser(ctx, userID)
	comment.User = user
	resp, err := h.buildCommentResponse(ctx, *comment)
	if err != nil {
		c.JSON(http.StatusCreated, comment)
		return
	}
	c.JSON(http.StatusCreated, resp)
}

func (h *Handler) UpdateComment(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req commentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	if service.ContainsProfanity(req.Content) {
		c.JSON(http.StatusBadRequest, gin.H{"message": "comment contains inappropriate language"})
		return
	}

	if err := h.repo.UpdateComment(c.Request.Context(), c.Param("id"), userID, req.Content); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "comment not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "updated"})
}

func (h *Handler) DeleteComment(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	if err := h.repo.DeleteComment(c.Request.Context(), c.Param("id"), userID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "comment not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *Handler) AddReaction(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	var req reactionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	if err := h.repo.UpsertCommentReaction(c.Request.Context(), userID, c.Param("id"), req.Reaction); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "reacted"})
}

func (h *Handler) RemoveReaction(c *gin.Context) {
	userID := middleware.GetAppUserID(c)
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "authentication required"})
		return
	}

	if err := h.repo.RemoveCommentReaction(c.Request.Context(), userID, c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "removed"})
}
