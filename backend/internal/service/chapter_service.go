package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

func CanEditChapter(roleName, status string) bool {
	if roleName == "Super Admin" || roleName == "Admin" {
		return true
	}
	switch status {
	case "published", "scheduled":
		return false
	default:
		return true
	}
}

func ValidateBeforeSubmit(ctx context.Context, repo *repository.Repository, ch *models.Chapter) error {
	switch ch.Format {
	case "light_novel", "text":
		t, err := repo.GetChapterTextContent(ctx, ch.ID)
		if err != nil || strings.TrimSpace(t.Content) == "" {
			return fmt.Errorf("text content required before submit")
		}
	case "ebook", "pdf", "epub":
		_, err := repo.GetChapterFile(ctx, ch.ID)
		if err != nil {
			return fmt.Errorf("ebook file required before submit")
		}
	default:
		if len(ch.Pages) == 0 {
			return fmt.Errorf("at least one page required before submit")
		}
	}
	return nil
}

type ChapterSnapshot struct {
	Chapter models.Chapter       `json:"chapter"`
	Pages   []models.ChapterPage `json:"pages,omitempty"`
	Text    string               `json:"text,omitempty"`
	File    *models.ChapterFile  `json:"file,omitempty"`
}

func FullSnapshot(ctx context.Context, repo *repository.Repository, ch *models.Chapter) ([]byte, error) {
	snap := ChapterSnapshot{Chapter: *ch, Pages: ch.Pages}
	if t, err := repo.GetChapterTextContent(ctx, ch.ID); err == nil {
		snap.Text = t.Content
	}
	if f, err := repo.GetChapterFile(ctx, ch.ID); err == nil {
		snap.File = f
	}
	return json.Marshal(snap)
}

func NextVersionNo(ctx context.Context, repo *repository.Repository, chapterID string) (int, error) {
	return repo.NextChapterVersionNo(ctx, chapterID)
}
