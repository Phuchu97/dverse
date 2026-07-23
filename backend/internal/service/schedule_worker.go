package service

import (
	"context"
	"encoding/json"
	"time"

	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

type ScheduleWorker struct {
	repo     *repository.Repository
	notifSvc *NotificationService
	interval time.Duration
}

func NewScheduleWorker(repo *repository.Repository, notifSvc *NotificationService) *ScheduleWorker {
	return &ScheduleWorker{repo: repo, notifSvc: notifSvc, interval: time.Minute}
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
		if w.notifSvc != nil {
			if series, err := w.repo.GetSeries(ctx, ch.SeriesID); err == nil {
				w.notifSvc.OnNewChapter(ctx, ch.SeriesID, series.TitleVN, ch.ChapterNumber, ch.ID)
			}
		}
	}
}

func SnapshotChapter(ch *models.Chapter) ([]byte, error) {
	return json.Marshal(ch)
}
