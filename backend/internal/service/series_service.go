package service

import (
	"context"
	"fmt"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

var ValidSeriesStatuses = map[string]bool{
	"ongoing": true, "completed": true, "hiatus": true, "upcoming": true,
}

var ValidContentFormats = map[string]bool{
	"manga": true, "light_novel": true, "webtoon": true, "novel": true,
}

func ValidateContentFormat(format string) error {
	if format == "" || ValidContentFormats[format] {
		return nil
	}
	return fmt.Errorf("invalid format: %s (allowed: manga, light_novel, webtoon, novel)", format)
}

func NormalizeContentFormat(format string) string {
	switch format {
	case "text", "ebook", "pdf", "epub":
		return "light_novel"
	default:
		return format
	}
}

func ValidateSeriesStatus(status string) error {
	if status == "" || ValidSeriesStatuses[status] {
		return nil
	}
	return fmt.Errorf("invalid series status: %s", status)
}

var ValidSeriesTypes = map[string]bool{
	"series": true, "oneshot": true,
}

func NormalizeSeriesType(seriesType string) string {
	if seriesType == "" {
		return "series"
	}
	return seriesType
}

func ValidateSeriesType(seriesType string) error {
	if seriesType == "" || ValidSeriesTypes[seriesType] {
		return nil
	}
	return fmt.Errorf("invalid series type: %s (allowed: series, oneshot)", seriesType)
}

func IsOneshotSeries(s *models.Series) bool {
	return s != nil && s.Type == "oneshot"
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
