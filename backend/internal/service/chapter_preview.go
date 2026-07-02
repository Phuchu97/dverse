package service

import (
	"strings"

	"github.com/dverse/backend/internal/models"
)

type PreviewResult struct {
	Chapter    *models.Chapter           `json:"chapter"`
	Pages      []models.ChapterPage      `json:"pages,omitempty"`
	TextPreview string                   `json:"textPreview,omitempty"`
	FileMeta   *models.ChapterFile       `json:"fileMeta,omitempty"`
	Limited    bool                      `json:"limited"`
}

func BuildPreview(ch *models.Chapter, textContent string, file *models.ChapterFile) *PreviewResult {
	res := &PreviewResult{Chapter: ch, Limited: false}
	switch ch.Format {
	case "light_novel", "text":
		content := textContent
		if ch.PreviewPercent != nil && *ch.PreviewPercent > 0 && *ch.PreviewPercent < 100 {
			cut := int(float64(len(content)) * (*ch.PreviewPercent / 100))
			if cut < len(content) {
				content = content[:cut]
				res.Limited = true
			}
		}
		res.TextPreview = content
	case "ebook", "pdf", "epub":
		res.FileMeta = file
	default:
		pages := ch.Pages
		if ch.PreviewPagesCount != nil && *ch.PreviewPagesCount > 0 && len(pages) > *ch.PreviewPagesCount {
			pages = pages[:*ch.PreviewPagesCount]
			res.Limited = true
		}
		res.Pages = pages
	}
	return res
}

func TruncateText(s string, percent float64) string {
	if percent <= 0 || percent >= 100 {
		return s
	}
	cut := int(float64(len(s)) * (percent / 100))
	if cut >= len(s) {
		return s
	}
	return strings.TrimSpace(s[:cut]) + "..."
}
