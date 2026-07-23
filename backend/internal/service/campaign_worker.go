package service

import (
	"context"
	"log"
	"time"

	"github.com/dverse/backend/internal/repository"
)

// CampaignWorker periodically picks up scheduled notification campaigns that
// are due and sends them via NotificationService.
type CampaignWorker struct {
	repo     *repository.Repository
	notifSvc *NotificationService
	interval time.Duration
}

func NewCampaignWorker(repo *repository.Repository, notifSvc *NotificationService) *CampaignWorker {
	return &CampaignWorker{repo: repo, notifSvc: notifSvc, interval: time.Minute}
}

func (w *CampaignWorker) Run(ctx context.Context) {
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

func (w *CampaignWorker) tick(ctx context.Context) {
	due, err := w.repo.ClaimDueCampaigns(ctx, time.Now())
	if err != nil {
		log.Printf("campaign worker: claim due: %v", err)
		return
	}
	for i := range due {
		if err := w.notifSvc.SendCampaign(ctx, &due[i]); err != nil {
			log.Printf("campaign worker: send %s: %v", due[i].ID, err)
		}
	}
}
