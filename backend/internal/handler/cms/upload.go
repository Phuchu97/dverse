package cms

import (
	"net/http"
	"strings"

	"github.com/dverse/backend/internal/storage"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type UploadHandler struct {
	storage *storage.MinioStorage
}

func NewUploadHandler(s *storage.MinioStorage) *UploadHandler {
	return &UploadHandler{storage: s}
}

func (h *UploadHandler) Upload(c *gin.Context) {
	file, header, err := c.Request.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": "file is required"})
		return
	}
	defer file.Close()

	contentType := header.Header.Get("Content-Type")
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	objectKey := "uploads/" + uuid.New().String() + "_" + header.Filename
	url, err := h.storage.Upload(c.Request.Context(), objectKey, file, header.Size, contentType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"url":       url,
		"objectKey": objectKey,
		"fileName":  header.Filename,
		"size":      header.Size,
	})
}

func (h *UploadHandler) Download(c *gin.Context) {
	objectName := strings.TrimPrefix(c.Param("objectName"), "/")
	obj, err := h.storage.GetObject(c.Request.Context(), objectName)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "file not found"})
		return
	}
	defer obj.Close()

	stat, err := obj.Stat()
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"message": "file not found"})
		return
	}

	c.Header("Content-Type", stat.ContentType)
	c.DataFromReader(http.StatusOK, stat.Size, stat.ContentType, obj, nil)
}
