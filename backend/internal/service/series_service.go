package service

import (
	"context"
	"fmt"

	"github.com/dverse/backend/internal/repository"
)

var ValidSeriesStatuses = map[string]bool{
	"ongoing": true, "completed": true, "hiatus": true, "upcoming": true,
}

func ValidateSeriesStatus(status string) error {
	if status == "" || ValidSeriesStatuses[status] {
		return nil
	}
	return fmt.Errorf("invalid series status: %s", status)
}

func ValidateSlugUnique(ctx context.Context, repo *repository.Repository, slug, excludeID string) error {
	if slug == "" {
		return nil
	}
	exists, err := repo.SlugExists(ctx, slug, excludeID)
	if err != nil {
		return err
	}
	if exists {
		return fmt.Errorf("slug already exists")
	}
	return nil
}
