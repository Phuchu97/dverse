package service

import (
	"context"
	"log"
	"time"

	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/repository"
)

// ViewFlushWorker periodically drains chapter view counters from Redis and
// applies them to Postgres in batches (chapters.view_count, series.view_count,
// chapter_view_daily rollup).
type ViewFlushWorker struct {
	repo     *repository.Repository
	cache    *cache.RedisCache
	interval time.Duration
}

func NewViewFlushWorker(repo *repository.Repository, cacheSvc *cache.RedisCache) *ViewFlushWorker {
	return &ViewFlushWorker{repo: repo, cache: cacheSvc, interval: time.Minute}
}

func (w *ViewFlushWorker) Run(ctx context.Context) {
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

func (w *ViewFlushWorker) tick(ctx context.Context) {
	deltas, err := w.cache.DrainChapterViews(ctx)
	if err != nil {
		log.Printf("view flush: drain redis: %v", err)
		return
	}
	if len(deltas) == 0 {
		return
	}
	if err := w.repo.ApplyViewDeltas(ctx, deltas); err != nil {
		log.Printf("view flush: apply deltas: %v", err)
	}
}
