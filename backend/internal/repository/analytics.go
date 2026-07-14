package repository

import (
	"context"
	"time"
)

type AnalyticsDayPoint struct {
	Date  string `json:"date"`
	Value int64  `json:"value"`
}

type AnalyticsViewsTrend struct {
	Series  []AnalyticsDayPoint `json:"series"`
	Chapter []AnalyticsDayPoint `json:"chapter"`
}

type AnalyticsOutputTrend struct {
	Uploads  []AnalyticsDayPoint `json:"uploads"`
	Approved []AnalyticsDayPoint `json:"approved"`
}

type AnalyticsDAUTrend struct {
	Points []AnalyticsDayPoint `json:"points"`
}

type AnalyticsFilter struct {
	CPFilter []string
	Format   string
	GenreID  string
	Days     int
}

func (f AnalyticsFilter) normalizedDays() int {
	if f.Days <= 0 {
		return 14
	}
	if f.Days > 90 {
		return 90
	}
	return f.Days
}

func (f AnalyticsFilter) rangeStart() time.Time {
	days := f.normalizedDays()
	now := time.Now().UTC()
	start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	return start.AddDate(0, 0, -(days - 1))
}

func emptyDaySeries(start time.Time, days int) []AnalyticsDayPoint {
	out := make([]AnalyticsDayPoint, days)
	for i := 0; i < days; i++ {
		d := start.AddDate(0, 0, i)
		out[i] = AnalyticsDayPoint{Date: d.Format("2006-01-02"), Value: 0}
	}
	return out
}

type analyticsDayCountRow struct {
	Day   time.Time
	Count int64
}

func mergeDayCounts(base []AnalyticsDayPoint, rows []analyticsDayCountRow) []AnalyticsDayPoint {
	byDate := make(map[string]int64, len(rows))
	for _, row := range rows {
		byDate[row.Day.UTC().Format("2006-01-02")] = row.Count
	}
	out := make([]AnalyticsDayPoint, len(base))
	for i, point := range base {
		out[i] = AnalyticsDayPoint{
			Date:  point.Date,
			Value: byDate[point.Date],
		}
	}
	return out
}

func (r *Repository) GetAnalyticsViewsTrend(ctx context.Context, f AnalyticsFilter) (*AnalyticsViewsTrend, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	seriesQ := r.db.WithContext(ctx).
		Table("reading_progress rp").
		Select("DATE(rp.updated_at) AS day, COUNT(*) AS count").
		Joins("JOIN series s ON s.id = rp.series_id AND s.is_deleted = false").
		Where("rp.updated_at >= ?", start)
	if len(f.CPFilter) > 0 {
		seriesQ = seriesQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		seriesQ = seriesQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		seriesQ = seriesQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var seriesRows []analyticsDayCountRow
	if err := seriesQ.Group("DATE(rp.updated_at)").Order("day").Scan(&seriesRows).Error; err != nil {
		return nil, err
	}

	// Proxy chapter reads: progress updates that reference a chapter.
	chapterQ := r.db.WithContext(ctx).
		Table("reading_progress rp").
		Select("DATE(rp.updated_at) AS day, COUNT(*) AS count").
		Joins("JOIN series s ON s.id = rp.series_id AND s.is_deleted = false").
		Where("rp.updated_at >= ? AND rp.chapter_id IS NOT NULL", start)
	if len(f.CPFilter) > 0 {
		chapterQ = chapterQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		chapterQ = chapterQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		chapterQ = chapterQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var chapterRows []analyticsDayCountRow
	if err := chapterQ.Group("DATE(rp.updated_at)").Order("day").Scan(&chapterRows).Error; err != nil {
		return nil, err
	}

	return &AnalyticsViewsTrend{
		Series:  mergeDayCounts(base, seriesRows),
		Chapter: mergeDayCounts(base, chapterRows),
	}, nil
}

func (r *Repository) GetAnalyticsOutputTrend(ctx context.Context, f AnalyticsFilter) (*AnalyticsOutputTrend, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	uploadQ := r.db.WithContext(ctx).
		Table("chapters c").
		Select("DATE(c.created_at) AS day, COUNT(*) AS count").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("c.is_deleted = false AND c.created_at >= ?", start)
	if len(f.CPFilter) > 0 {
		uploadQ = uploadQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		uploadQ = uploadQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		uploadQ = uploadQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var uploadRows []analyticsDayCountRow
	if err := uploadQ.Group("DATE(c.created_at)").Order("day").Scan(&uploadRows).Error; err != nil {
		return nil, err
	}

	approvedQ := r.db.WithContext(ctx).
		Table("chapter_approval_logs cal").
		Select("DATE(cal.created_at) AS day, COUNT(*) AS count").
		Joins("JOIN chapters c ON c.id = cal.chapter_id AND c.is_deleted = false").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("cal.action = ? AND cal.created_at >= ?", "approve", start)
	if len(f.CPFilter) > 0 {
		approvedQ = approvedQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		approvedQ = approvedQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		approvedQ = approvedQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var approvedRows []analyticsDayCountRow
	if err := approvedQ.Group("DATE(cal.created_at)").Order("day").Scan(&approvedRows).Error; err != nil {
		return nil, err
	}

	return &AnalyticsOutputTrend{
		Uploads:  mergeDayCounts(base, uploadRows),
		Approved: mergeDayCounts(base, approvedRows),
	}, nil
}

func (r *Repository) GetAnalyticsDAUTrend(ctx context.Context, days int) (*AnalyticsDAUTrend, error) {
	f := AnalyticsFilter{Days: days}
	n := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, n)

	var rows []analyticsDayCountRow
	err := r.db.WithContext(ctx).
		Table("users").
		Select("DATE(last_login_at) AS day, COUNT(DISTINCT id) AS count").
		Where("last_login_at IS NOT NULL AND last_login_at >= ?", start).
		Group("DATE(last_login_at)").
		Order("day").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	return &AnalyticsDAUTrend{Points: mergeDayCounts(base, rows)}, nil
}
