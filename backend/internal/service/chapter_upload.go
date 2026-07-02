package service

import (
	"bytes"
	"context"
	"fmt"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"path/filepath"
	"strings"

	"github.com/disintegration/imaging"
	"github.com/dverse/backend/internal/storage"
	"github.com/google/uuid"
)

const MaxUploadBytes = 10 << 20 // 10MB

type PageUploadResult struct {
	ObjectKey string
	URL       string
	Width     int
	Height    int
	SizeKb    int
}

type ChapterUploadService struct {
	storage *storage.MinioStorage
}

func NewChapterUploadService(s *storage.MinioStorage) *ChapterUploadService {
	return &ChapterUploadService{storage: s}
}

func (s *ChapterUploadService) UploadPage(ctx context.Context, cpID, seriesID, chapterID string, pageNo int, r io.Reader, size int64, contentType, filename string) (*PageUploadResult, error) {
	if size > MaxUploadBytes {
		return nil, fmt.Errorf("file exceeds 10MB limit")
	}
	data, err := io.ReadAll(io.LimitReader(r, MaxUploadBytes+1))
	if err != nil {
		return nil, err
	}
	if int64(len(data)) > MaxUploadBytes {
		return nil, fmt.Errorf("file exceeds 10MB limit")
	}

	img, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, fmt.Errorf("invalid image: %w", err)
	}
	bounds := img.Bounds()
	w, h := bounds.Dx(), bounds.Dy()
	if w > 2000 {
		img = imaging.Resize(img, 2000, 0, imaging.Lanczos)
		bounds = img.Bounds()
		w, h = bounds.Dx(), bounds.Dy()
	}

	var buf bytes.Buffer
	if err := imaging.Encode(&buf, img, imaging.JPEG, imaging.JPEGQuality(85)); err != nil {
		return nil, err
	}

	ext := strings.ToLower(filepath.Ext(filename))
	if ext == "" {
		ext = ".jpg"
	}
	objectKey := fmt.Sprintf("cp/%s/series/%s/chapters/%s/page_%d_%s%s", cpID, seriesID, chapterID, pageNo, uuid.New().String()[:8], ext)
	url, err := s.storage.Upload(ctx, objectKey, &buf, int64(buf.Len()), "image/jpeg")
	if err != nil {
		return nil, err
	}
	return &PageUploadResult{
		ObjectKey: objectKey,
		URL:       url,
		Width:     w,
		Height:    h,
		SizeKb:    buf.Len() / 1024,
	}, nil
}
