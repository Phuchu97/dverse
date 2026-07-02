package service

import (
	"context"
	"encoding/json"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

type ScheduleWorker struct {
	repo *repository.Repository
	interval time.Duration
}

func NewScheduleWorker(repo *repository.Repository) *ScheduleWorker {
	return &ScheduleWorker{repo: repo, interval: time.Minute}
}

func (w *ScheduleWorker) Run(ctx context.Context) {
	ticker := time.NewTicker(w.interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			w.tick(ctx)
		}
	}
}

func (w *ScheduleWorker) tick(ctx context.Context) {
	items, err := w.repo.ListScheduledChaptersDue(ctx, time.Now())
	if err != nil {
		return
	}
	for _, ch := range items {
		now := time.Now()
		ch.Status = "published"
		ch.PublishedAt = &now
		_ = w.repo.UpdateChapter(ctx, &ch)
		_ = w.repo.SetFirstChapterPublishedAt(ctx, ch.SeriesID, now)
		_ = w.repo.LogChapterApproval(ctx, &models.ChapterApprovalLog{
			ChapterID: ch.ID, Action: "auto_publish",
		})
	}
}

func SnapshotChapter(ch *models.Chapter) ([]byte, error) {
	return json.Marshal(ch)
}
